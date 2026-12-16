
import os
import re
import logging
from datetime import date, datetime, time, timedelta, timezone
from typing import Literal

import jwt

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from mysql.connector import Error, IntegrityError
from pydantic import BaseModel, Field

from database.connection import get_db_connection
from api.notifications import _send_email


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/consultations",
    tags=["Consultations"]
)


# =========================================================
# CONFIGURATION
# =========================================================

BD_TIMEZONE = timezone(timedelta(hours=6))

JWT_SECRET = os.getenv("JWT_SECRET")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

WORKING_DAYS = {6, 0, 1, 2, 3}

OPENING_HOUR = 9
CLOSING_HOUR = 17

CONSULTATION_TYPES = {
    "study",
    "scholarship",
    "application"
}

CONSULTATION_LABELS = {
    "study": "Study Abroad Guidance",
    "scholarship": "Scholarship Guidance",
    "application": "Application Support"
}

optional_bearer = HTTPBearer(auto_error=False)


# =========================================================
# REQUEST MODEL
# =========================================================

class ConsultationBookingRequest(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: str = Field(min_length=5, max_length=255)
    phone: str = Field(min_length=7, max_length=30)
    country: str = Field(min_length=1, max_length=100)

    consultationType: Literal[
        "study",
        "scholarship",
        "application"
    ]

    message: str | None = Field(
        default=None,
        max_length=3000
    )

    bookingDate: date
    startTime: str


# =========================================================
# DATABASE HELPERS
# =========================================================

def _connection():
    try:
        return get_db_connection()

    except Error:
        logger.exception("Consultation database connection failed.")

        raise HTTPException(
            status_code=503,
            detail="Unable to connect to the database."
        )


# =========================================================
# OPTIONAL STUDENT AUTHENTICATION
# =========================================================

def get_optional_student(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        optional_bearer
    ),
):
    """
    Valid JWT:
        Return the authenticated active student.

    No Authorization header:
        Return None and allow guest booking.

    Invalid or expired JWT:
        Reject the request.
    """

    if credentials is None:
        return None

    if not JWT_SECRET:
        logger.error("JWT_SECRET is not configured.")

        raise HTTPException(
            status_code=500,
            detail="Authentication configuration is unavailable."
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            JWT_SECRET,
            algorithms=[JWT_ALGORITHM]
        )

        user_id = payload.get("user_id")

        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token."
            )

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=401,
            detail="Your session has expired. Please log in again."
        )

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token."
        )

    connection = _connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT id, name, email, role, is_active
            FROM users
            WHERE id = %s
            LIMIT 1
            """,
            (user_id,)
        )

        student = cursor.fetchone()

    except Error:
        logger.exception("Could not verify consultation booking user.")

        raise HTTPException(
            status_code=500,
            detail="Unable to verify your account."
        )

    finally:
        cursor.close()
        connection.close()

    if not student or student["role"] != "student":
        raise HTTPException(
            status_code=403,
            detail="Only student accounts can book authenticated consultations."
        )

    if not student["is_active"]:
        raise HTTPException(
            status_code=403,
            detail="Your student account is inactive."
        )

    return student


# =========================================================
# DATE AND TIME HELPERS
# =========================================================

def _get_current_datetime():
    return datetime.now(BD_TIMEZONE)


def _get_next_working_dates():
    """
    Return the next five working dates, including today
    when today is a working day.
    """

    today = _get_current_datetime().date()

    dates = []
    current_date = today

    while len(dates) < 5:
        if current_date.weekday() in WORKING_DAYS:
            dates.append(current_date)

        current_date += timedelta(days=1)

    return dates


def _get_time_slots():
    """
    Generate hourly slots from 09:00 to 17:00.
    """

    slots = []

    for hour in range(OPENING_HOUR, CLOSING_HOUR):
        start = time(hour, 0)
        end = time(hour + 1, 0)

        slots.append({
            "startTime": start.strftime("%H:%M"),
            "endTime": end.strftime("%H:%M")
        })

    return slots



def _normalize_db_time(value):
    """
    Convert MySQL TIME values into Python datetime.time.

    mysql.connector may return TIME as timedelta.
    """
    if isinstance(value, timedelta):
        total_seconds = int(value.total_seconds())

        hours, remainder = divmod(total_seconds, 3600)
        minutes, seconds = divmod(remainder, 60)

        return time(hours, minutes, seconds)

    if isinstance(value, time):
        return value

    if isinstance(value, str):
        return datetime.strptime(value, "%H:%M:%S").time()

    raise ValueError(
        f"Unsupported database TIME value: {type(value)}"
    )


def _parse_start_time(value: str):
    try:
        parsed = datetime.strptime(
            value,
            "%H:%M"
        ).time()

        if parsed.minute != 0:
            raise ValueError

        if not OPENING_HOUR <= parsed.hour < CLOSING_HOUR:
            raise ValueError

        return parsed

    except ValueError:
        raise HTTPException(
            status_code=422,
            detail="Please select a valid one-hour consultation slot."
        )


def _validate_email(email: str):
    email = email.strip()

    if not re.fullmatch(
        r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+",
        email
    ):
        raise HTTPException(
            status_code=422,
            detail="Please provide a valid email address."
        )

    return email.lower()


def _validate_booking_date(booking_date: date):
    available_dates = _get_next_working_dates()

    if booking_date not in available_dates:
        raise HTTPException(
            status_code=400,
            detail=(
                "The selected consultation date is no longer available. "
                "Please refresh the available dates."
            )
        )

    if booking_date.weekday() not in WORKING_DAYS:
        raise HTTPException(
            status_code=400,
            detail="Consultations are not available on Fridays and Saturdays."
        )


def _validate_future_slot(booking_date: date, start_time: time):
    now = _get_current_datetime()

    selected_datetime = datetime.combine(
        booking_date,
        start_time,
        tzinfo=BD_TIMEZONE
    )

    if selected_datetime <= now:
        raise HTTPException(
            status_code=400,
            detail="This consultation time has already passed. Please select another slot."
        )


# =========================================================
# GET CONSULTATION AVAILABILITY
# =========================================================


@router.get("/availability")
def get_consultation_availability():

    connection = _connection()
    cursor = connection.cursor(dictionary=True)

    try:
        dates = _get_next_working_dates()
        slots = _get_time_slots()

        placeholders = ", ".join(["%s"] * len(dates))

        cursor.execute(
            f"""
            SELECT booking_date, start_time
            FROM consultation_bookings
            WHERE booking_date IN ({placeholders})
              AND status IN ('booked', 'completed')
            """,
            tuple(dates)
        )

        booked_rows = cursor.fetchall()

        # Normalize MySQL date and TIME values before comparison.
        booked_slots = set()

        for row in booked_rows:
            booking_date = row["booking_date"]

            if isinstance(booking_date, datetime):
                booking_date = booking_date.date()

            booking_time = _normalize_db_time(
                row["start_time"]
            )

            booked_slots.add(
                (booking_date, booking_time)
            )

        now = _get_current_datetime()

        result_dates = []

        for booking_date in dates:
            day_slots = []

            for slot in slots:
                start = datetime.strptime(
                    slot["startTime"],
                    "%H:%M"
                ).time()

                selected_datetime = datetime.combine(
                    booking_date,
                    start,
                    tzinfo=BD_TIMEZONE
                )

                is_booked = (
                    booking_date,
                    start
                ) in booked_slots

                is_past = selected_datetime <= now

                if is_booked:
                    slot_status = "booked"
                elif is_past:
                    slot_status = "unavailable"
                else:
                    slot_status = "available"

                day_slots.append({
                    **slot,
                    "status": slot_status
                })

            result_dates.append({
                "date": booking_date.isoformat(),
                "day": booking_date.strftime("%A"),
                "slots": day_slots
            })

        return {
            "status": "success",
            "timezone": "Asia/Dhaka",
            "dates": result_dates
        }

    except (Error, ValueError):
        logger.exception(
            "Unable to retrieve consultation availability."
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve consultation availability."
        )

    finally:
        cursor.close()
        connection.close()



# =========================================================
# BOOK CONSULTATION
# =========================================================

@router.post("/book", status_code=201)
def book_consultation(
    data: ConsultationBookingRequest,
    student=Depends(get_optional_student)
):

    # -----------------------------------------------------
    # 1. Validate submitted details
    # -----------------------------------------------------

    name = data.name.strip()
    email = _validate_email(data.email)
    phone = data.phone.strip()
    country = data.country.strip()

    message = (
        data.message.strip()
        if data.message and data.message.strip()
        else None
    )

    if len(name) < 2:
        raise HTTPException(
            status_code=422,
            detail="Please provide your full name."
        )

    if not phone:
        raise HTTPException(
            status_code=422,
            detail="Please provide your phone number."
        )

    if not country:
        raise HTTPException(
            status_code=422,
            detail="Please select your preferred study destination."
        )

    start_time = _parse_start_time(data.startTime)

    _validate_booking_date(data.bookingDate)
    _validate_future_slot(data.bookingDate, start_time)

    end_time = time(
        start_time.hour + 1,
        0
    )

    user_id = student["id"] if student else None

    consultation_label = CONSULTATION_LABELS[
        data.consultationType
    ]

    formatted_date = data.bookingDate.strftime(
        "%A, %d %B %Y"
    )

    formatted_start = datetime.combine(
        data.bookingDate,
        start_time
    ).strftime("%I:%M %p")

    formatted_end = datetime.combine(
        data.bookingDate,
        end_time
    ).strftime("%I:%M %p")

    # -----------------------------------------------------
    # 2. Save booking and private notification
    #    in the same transaction
    # -----------------------------------------------------

    connection = _connection()
    cursor = connection.cursor()

    booking_id = None
    notification_id = None

    try:

        cursor.execute(
            """
            INSERT INTO consultation_bookings (
                user_id,
                name,
                email,
                phone,
                country,
                consultation_type,
                reason,
                booking_date,
                start_time,
                end_time,
                status
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'booked')
            """,
            (
                user_id,
                name,
                email,
                phone,
                country,
                data.consultationType,
                message,
                data.bookingDate,
                start_time,
                end_time
            )
        )

        booking_id = cursor.lastrowid

        # -------------------------------------------------
        # 3. Create notification for registered students
        # -------------------------------------------------

        if student:

            notification_title = "Your Consultation Is Confirmed!"

            notification_message = (
    f"Hello {name}, your {consultation_label} session is confirmed!\n"
    f"Date: {formatted_date}"
    f"Time: {formatted_start} - {formatted_end} "
    f"(Bangladesh Standard Time, UTC+6).\n"
    f"Booking Reference ID: #{booking_id}\n"
    f"Please keep this reference ID for future communication.\n"
    f"We look forward to helping you with your study abroad journey!"
)

            cursor.execute(
                """
                INSERT INTO notifications (
                    title,
                    message,
                    audience,
                    channels,
                    created_by,
                    type,
                    link,
                    unique_key
                )
                VALUES (
                    %s,
                    %s,
                    'system',
                    'in_app,email',
                    NULL,
                    'consultation',
                    %s,
                    %s
                )
                """,
                (
                    notification_title,
                    notification_message,
                    "/dashboard/notifications",
                    f"consultation_booking_{booking_id}"
                )
            )

            notification_id = cursor.lastrowid

            # Link notification to this student only.
            cursor.execute(
                """
                INSERT INTO user_notifications (
                    notification_id,
                    user_id
                )
                VALUES (%s, %s)
                """,
                (
                    notification_id,
                    user_id
                )
            )

        # Commit booking and notification together.
        connection.commit()

    except IntegrityError as exc:

        connection.rollback()

        if exc.errno == 1062:
            raise HTTPException(
                status_code=409,
                detail=(
                    "Sorry, this consultation slot has just been booked. "
                    "Please select another available time."
                )
            )

        logger.exception("Consultation booking integrity error.")

        raise HTTPException(
            status_code=500,
            detail="Unable to complete your consultation booking."
        )

    except Error:

        connection.rollback()

        logger.exception("Consultation booking database error.")

        raise HTTPException(
            status_code=500,
            detail="Unable to save your consultation booking."
        )

    finally:
        cursor.close()
        connection.close()

    # -----------------------------------------------------
    # 4. Send confirmation email after successful commit
    # -----------------------------------------------------

    email_sent = False

    email_subject = (
        "Your ScholarX Consultation Booking Confirmation"
    )

    email_body = f"""
Hello {name},

Your consultation with ScholarX has been successfully booked.

BOOKING DETAILS
--------------------------------------------------

Booking Reference: #{booking_id}
Consultation Type: {consultation_label}
Date: {formatted_date}
Time: {formatted_start} - {formatted_end}
Timezone: Bangladesh Standard Time (UTC+6)

Name: {name}
Email: {email}
Phone: {phone}
Preferred Destination: {country}

Reason for Consultation:
{message or "Not provided"}

--------------------------------------------------

Please keep your booking reference for future communication.

If you have any questions, please contact the ScholarX team.

Thank you for choosing ScholarX.

Best regards,
ScholarX Team
"""

    try:
        _send_email(
            email,
            email_subject,
            email_body
        )

        email_sent = True

    except Exception:
        logger.exception(
            "Confirmation email failed for consultation booking #%s",
            booking_id
        )

    # -----------------------------------------------------
    # 5. Return confirmation
    # -----------------------------------------------------

    return {
        "status": "success",
        "message": "Your consultation has been booked successfully.",

        "booking": {
            "id": booking_id,
            "name": name,
            "email": email,
            "phone": phone,
            "country": country,
            "consultationType": data.consultationType,
            "reason": message,
            "bookingDate": data.bookingDate.isoformat(),
            "startTime": start_time.strftime("%H:%M"),
            "endTime": end_time.strftime("%H:%M"),
            "status": "booked"
        },

        "confirmation": {
            "studentType": "registered" if student else "guest",
            "inAppNotification": notification_id is not None,
            "notificationId": notification_id,
            "emailSent": email_sent
        }
    }
