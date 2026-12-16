import {
    ArrowRight,
    CalendarCheck,
    Check,
    CheckCircle2,
    Clock3,
    GraduationCap,
    Headphones,
    MessageCircleMore,
    ShieldCheck,
    Sparkles,
    UserRound,
    Video,
} from "lucide-react";
import { useEffect, useState } from "react";


const consultationTypes = [
    {
        id: "study",
        title: "Study Abroad Guidance",
        desc: "Find the right country, university, and program.",
        icon: GraduationCap,
    },
    {
        id: "scholarship",
        title: "Scholarship Guidance",
        desc: "Understand scholarships and your eligibility.",
        icon: Sparkles,
    },
    {
        id: "application",
        title: "Application Support",
        desc: "Get help planning your application journey.",
        icon: Headphones,
    },
];

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

// Parse YYYY-MM-DD as a local date to avoid UTC date shifting.
const parseLocalDate = (dateString) => {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
};

const formatTime = (time) => {
    if (!time) return "";

    const [hour, minute] = time.split(":").map(Number);
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;
};

const fetchConsultationAvailability = async () => {
    const response = await fetch(
        `${API_BASE_URL}/api/consultations/availability`
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail || "Unable to load consultation availability."
        );
    }

    return data.dates || [];
};

const formatBookingDate = (dateString) => {
    if (!dateString) return "Not selected";

    return parseLocalDate(dateString).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

const getApiErrorMessage = (data) => {
    const detail = data?.detail;

    if (typeof detail === "string") {
        return detail;
    }

    if (Array.isArray(detail)) {
        return detail
            .map((error) => {
                const field = error.loc?.at(-1);
                const message = error.msg || "Invalid input";

                if (field && field !== "body") {
                    return `${field}: ${message}`;
                }

                return message;
            })
            .join("\n");
    }

    if (detail && typeof detail === "object") {
        return detail.message || detail.msg || "Invalid request.";
    }

    return data?.message || "Something went wrong. Please try again.";
};

const validateField = (name, value) => {
    const trimmedValue = value.trim();

    switch (name) {
        case "name":
            if (!trimmedValue) return "Please enter your full name.";
            if (trimmedValue.length < 2)
                return "Name must contain at least 2 characters.";
            if (trimmedValue.length > 80)
                return "Name cannot exceed 80 characters.";
            if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(trimmedValue))
                return "Please enter a valid name.";
            return "";

        case "email":
            if (!trimmedValue) return "Please enter your email address.";
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedValue))
                return "Please enter a valid email address.";
            return "";

        case "phone": {
            if (!trimmedValue) return "Please enter your phone number.";

            const normalizedPhone = trimmedValue.replace(/[\s-]/g, "");

            if (!/^(?:\+?880|0)1[3-9]\d{8}$/.test(normalizedPhone)) {
                return "Enter a valid Bangladesh mobile number (e.g. 01712345678).";
            }

            return "";
        }

        case "country":
            if (!trimmedValue) return "Please select your preferred destination.";
            return "";

        default:
            return "";
    }
};

const getFieldClass = (hasError) =>
    `w-full rounded-xl border ${
        hasError
            ? "border-rose-400 bg-rose-50 focus:border-rose-500 focus:ring-rose-500/10"
            : "border-slate-200 bg-slate-50 focus:border-indigo-500 focus:ring-indigo-500/10"
    } px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4`;

const benefits = [
    "Personalized guidance from an education expert",
    "Get clarity on countries, universities & programs",
    "Discuss scholarships and eligibility",
    "Create a practical study-abroad roadmap",
];

export default function BookConsultation() {
    const [consultationType, setConsultationType] = useState("study");

    const [availableDates, setAvailableDates] = useState([]);
    const [selectedDate, setSelectedDate] = useState("");
    const [selectedTime, setSelectedTime] = useState("");

    const [loadingAvailability, setLoadingAvailability] = useState(true);
    const [bookingLoading, setBookingLoading] = useState(false);

    const [bookingError, setBookingError] = useState("");
    const [bookingSuccess, setBookingSuccess] = useState("");

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        country: "",
        message: "",
    });
    const [touched, setTouched] = useState({});

const fieldErrors = {
    name: validateField("name", formData.name),
    email: validateField("email", formData.email),
    phone: validateField("phone", formData.phone),
    country: validateField("country", formData.country),
};

const isFormValid = Object.values(fieldErrors).every(
    (error) => !error
);

const showFieldError = (field) =>
    touched[field] && fieldErrors[field];

    useEffect(() => {
    let isMounted = true;

    const fetchAvailability = async () => {
        try {
            const dates = await fetchConsultationAvailability();

            if (!isMounted) return;

            setAvailableDates(dates);

            const firstAvailableDate = dates.find((date) =>
                date.slots?.some(
                    (slot) => slot.status === "available"
                )
            );

            setSelectedDate(firstAvailableDate?.date || "");

            setSelectedTime(
                firstAvailableDate?.slots?.find(
                    (slot) => slot.status === "available"
                )?.startTime || ""
            );

            setBookingError("");
        } catch (error) {
            if (!isMounted) return;

            console.error("Availability loading failed:", error);
            setBookingError(error.message);
        } finally {
            if (isMounted) {
                setLoadingAvailability(false);
            }
        }
    };

    fetchAvailability();

    return () => {
        isMounted = false;
    };
}, []);


useEffect(() => {
    const refreshAvailability = async () => {
        if (document.visibilityState !== "visible") return;

        try {
            const dates = await fetchConsultationAvailability();

            setAvailableDates(dates);

            // If the selected time has become unavailable,
            // clear it so the user cannot submit that slot.
            const currentDate = dates.find(
                (date) => date.date === selectedDate
            );

            const selectedTimeStillAvailable =
                currentDate?.slots?.some(
                    (slot) =>
                        slot.startTime === selectedTime &&
                        slot.status === "available"
                );

            if (selectedTime && !selectedTimeStillAvailable) {
                setSelectedTime("");
            }
        } catch (error) {
            console.error(
                "Automatic availability refresh failed:",
                error
            );
        }
    };

    const interval = setInterval(refreshAvailability, 30000);

    window.addEventListener("focus", refreshAvailability);

    return () => {
        clearInterval(interval);
        window.removeEventListener("focus", refreshAvailability);
    };
}, [selectedDate, selectedTime]);


    const selectedDateData = availableDates.find(
        (item) => item.date === selectedDate
    );

    const selectedDateSlots = selectedDateData?.slots || [];

    const selectedSlot = selectedDateSlots.find(
        (slot) =>
            slot.startTime === selectedTime &&
            slot.status === "available"
    );

    const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
        ...previous,
        [name]: value,
    }));

    setBookingError("");
    setBookingSuccess("");
};

const handleBlur = (e) => {
    const { name } = e.target;

    setTouched((previous) => ({
        ...previous,
        [name]: true,
    }));
};

    const handleDateSelect = (date) => {
        const dateData = availableDates.find(
            (item) => item.date === date
        );

        const firstAvailableSlot = dateData?.slots.find(
            (slot) => slot.status === "available"
        );

        setSelectedDate(date);
        setSelectedTime(firstAvailableSlot?.startTime || "");
        setBookingError("");
        setBookingSuccess("");
    };

    const handleTimeSelect = (time) => {
        setSelectedTime(time);
        setBookingError("");
        setBookingSuccess("");
    };

const handleSubmit = async (e) => {
    e.preventDefault();

    setBookingError("");
    setBookingSuccess("");

    // Validate all required fields.
    setTouched({
        name: true,
        email: true,
        phone: true,
        country: true,
    });

    if (!isFormValid) {
        setBookingError(
            "Please correct the highlighted fields before continuing."
        );
        return;
    }

    if (!selectedDate || !selectedTime || !selectedSlot) {
        setBookingError(
            "Please select an available consultation date and time."
        );
        return;
    }

    setBookingLoading(true);

    try {
        const payload = {
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
            country: formData.country,
            consultationType,
            message: formData.message.trim() || null,
            bookingDate: selectedDate,
            startTime: selectedTime,
        };

        const token = localStorage.getItem("token");

        const response = await fetch(
            `${API_BASE_URL}/api/consultations/book`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token
                        ? { Authorization: `Bearer ${token}` }
                        : {}),
                },
                body: JSON.stringify(payload),
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(getApiErrorMessage(data));
        }

        setBookingSuccess(
            data.message ||
            "Your consultation has been booked successfully."
        );

        // Refresh availability after a successful booking.
        setLoadingAvailability(true);

        try {
            const dates = await fetchConsultationAvailability();

            setAvailableDates(dates);

            const currentDate = dates.find(
                (date) => date.date === selectedDate
            );

            if (currentDate) {
                setSelectedDate(currentDate.date);
                setSelectedTime("");
            } else {
                const nextAvailableDate = dates.find((date) =>
                    date.slots?.some(
                        (slot) => slot.status === "available"
                    )
                );

                setSelectedDate(nextAvailableDate?.date || "");
                setSelectedTime("");
            }
        } catch (refreshError) {
            console.error(
                "Availability refresh failed:",
                refreshError
            );
        } finally {
            setLoadingAvailability(false);
        }

        // Clear the form after successful booking.
        setFormData({
            name: "",
            email: "",
            phone: "",
            country: "",
            message: "",
        });

        setTouched({});

    } catch (error) {
        console.error("Consultation booking failed:", error);
        setBookingError(error.message);
    } finally {
        setBookingLoading(false);
    }
};



    return (
        <main className="min-h-screen bg-slate-50">
            {/* ========================================================= */}
            {/* HERO */}
            {/* ========================================================= */}

            <section className="relative overflow-hidden bg-slate-950">
                {/* Background decoration */}
<div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />

<div className="absolute -bottom-48 -right-32 h-125 w-125 rounded-full bg-sky-600/20 blur-3xl" />

<div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(99,102,241,0.18),transparent_34%),radial-gradient(circle_at_80%_75%,rgba(14,165,233,0.14),transparent_32%)]" />

{/* Subtle center glow */}
<div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/5 blur-3xl" />

{/* background frame */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />

                <div className="relative mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 pt-25 pb-20 md:pt-35 lg:pb-25">
                    <div className="grid items-center gap-14 lg:grid-cols-[1.1fr_0.9fr]">
                        {/* Hero content */}
                        <div>
                            <div className="mb-6 inline-flex items-center gap-2 rounded-full text-slate-300 border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold backdrop-blur">
                                <CalendarCheck className="text-sky-400" size={16} />
                                <span>Book a Consultation</span>
                            </div>

                            <h1 className="max-w-3xl text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                                Your study abroad journey,
                                <span className="block bg-linear-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
                                    planned with confidence.
                                </span>
                            </h1>

                            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-400">
                                Talk to a ScholarX education expert and get personalized
                                guidance on countries, universities, scholarships, programs,
                                and your next steps.
                            </p>

                            {/* Trust row */}
                            <div className="mt-8 flex flex-wrap gap-5 text-sm text-slate-300">
                                <div className="flex items-center gap-2">
                                    <CheckCircle2
                                        size={18}
                                        className="text-emerald-400"
                                    />
                                    Expert guidance
                                </div>

                                <div className="flex items-center gap-2">
                                    <CheckCircle2
                                        size={18}
                                        className="text-emerald-400"
                                    />
                                    Personalized advice
                                </div>

                                <div className="flex items-center gap-2">
                                    <CheckCircle2
                                        size={18}
                                        className="text-emerald-400"
                                    />
                                    1-on-1 consultation
                                </div>
                            </div>
                        </div>

                        {/* Hero floating card */}
                        <div className="relative">
                            <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-indigo-500/20 blur-2xl" />

                            <div className="relative rounded-3xl border border-white/10 bg-white/6 p-6 shadow-2xl backdrop-blur-xl">
                                <div className="flex items-center gap-4">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/20">
                                        <UserRound size={26} />
                                    </div>

                                    <div>
                                        <p className="text-sm text-slate-400">
                                            Your consultation
                                        </p>

                                        <h3 className="mt-1 font-bold text-white">
                                            With a ScholarX Expert
                                        </h3>
                                    </div>
                                </div>

                                <div className="my-6 h-px bg-white/10" />

                                <div className="space-y-4">
                                    <div className="flex items-center gap-3 text-sm text-slate-300">
                                        <Clock3
                                            size={18}
                                            className="text-indigo-400"
                                        />
                                        30–45 minute session
                                    </div>

                                    <div className="flex items-center gap-3 text-sm text-slate-300">
                                        <Video
                                            size={18}
                                            className="text-indigo-400"
                                        />
                                        Online video consultation
                                    </div>

                                    <div className="flex items-center gap-3 text-sm text-slate-300">
                                        <MessageCircleMore
                                            size={18}
                                            className="text-indigo-400"
                                        />
                                        Personalized discussion
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ========================================================= */}
            {/* FACTS / BENEFITS BAR */}
            {/* ========================================================= */}

            <section className="relative z-30 -mt-14 xl:-mt-10  px-6 lg:px-8">
                <div className="mx-auto max-w-7xl">
                    <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl sm:grid-cols-2 lg:grid-cols-4">

                        {benefits.map((benefit) => (
                            <div
                                key={benefit}
                                className="group flex items-center gap-4 p-6 transition-colors duration-300 hover:bg-slate-50 lg:px-7"
                            >
                                {/* Icon */}
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-all duration-300 group-hover:scale-105 group-hover:bg-indigo-50 group-hover:text-indigo-600">
                                    <Check
                                        size={18}
                                        strokeWidth={2.5}
                                    />
                                </div>

                                {/* Text */}
                                <p className="text-sm font-semibold leading-5 text-slate-700">
                                    {benefit}
                                </p>
                            </div>
                        ))}

                    </div>
                </div>
            </section>

            {/* ========================================================= */}
            {/* BOOKING SECTION */}
            {/* ========================================================= */}

            <section className="relative py-20 lg:py-28">
                <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
                    <div className="mb-12 max-w-2xl">
                        <div className="mb-4 flex items-center gap-3">
                            <span className="h-px w-8 bg-indigo-600" />

                            <span className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-600">
                                Let's get started
                            </span>
                        </div>

                        <h2 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
                            Book your
                            <span className="text-indigo-600">
                                {" "}consultation.
                            </span>
                        </h2>

                        <p className="mt-5 max-w-lg text-base leading-7 text-slate-600 md:text-lg">
                            Tell us a little about yourself, choose what you need help
                            with, and select a convenient time.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
                            {/* ================================================= */}
                            {/* MAIN FORM */}
                            {/* ================================================= */}

                            <div className="space-y-8">
                                {/* Consultation type */}
                                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                                    <div className="mb-6">
                                        <p className="text-lg font-bold text-slate-950">
                                            What can we help you with?
                                        </p>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Choose the area you'd like to discuss.
                                        </p>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-3">
                                        {consultationTypes.map((item) => {
                                            const Icon = item.icon;
                                            const active =
                                                consultationType === item.id;

                                            return (
                                                <button
                                                    type="button"
                                                    key={item.id}
                                                    onClick={() =>
                                                        setConsultationType(item.id)
                                                    }
                                                    className={`group cursor-pointer rounded-2xl border p-5 text-left transition-all duration-200 ${active
                                                        ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/10"
                                                        : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"
                                                        }`}
                                                >
                                                    <div
                                                        className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${active
                                                            ? "bg-indigo-600 text-white"
                                                            : "bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-600"
                                                            }`}
                                                    >
                                                        <Icon size={21} />
                                                    </div>

                                                    <h3 className="font-bold text-slate-900">
                                                        {item.title}
                                                    </h3>

                                                    <p className="mt-2 text-sm leading-6 text-slate-500">
                                                        {item.desc}
                                                    </p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Personal details */}
                                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                                    <div className="mb-6">
                                        <p className="text-lg font-bold text-slate-950">
                                            Your details
                                        </p>

                                        <p className="mt-1 text-sm text-slate-500">
                                            We'll use these details to confirm your consultation.
                                        </p>
                                    </div>

                                    <div className="grid gap-5 sm:grid-cols-2">
                                        <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
        Full name
    </label>

    <input
        type="text"
        name="name"
        value={formData.name}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder="Your full name"
        required
        maxLength={80}
        className={getFieldClass(showFieldError("name"))}
    />

    {showFieldError("name") && (
        <p className="mt-1.5 text-xs font-medium text-rose-600">
            {fieldErrors.name}
        </p>
    )}
</div>

                                        <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
        Email address
    </label>

    <input
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder="you@example.com"
        required
        className={getFieldClass(showFieldError("email"))}
    />

    {showFieldError("email") && (
        <p className="mt-1.5 text-xs font-medium text-rose-600">
            {fieldErrors.email}
        </p>
    )}
</div>

                                        <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
        Phone number
    </label>

    <input
        type="tel"
        name="phone"
        value={formData.phone}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder="+880 1XXX XXXXXX"
        required
        maxLength={20}
        className={getFieldClass(showFieldError("phone"))}
    />

    {showFieldError("phone") && (
        <p className="mt-1.5 text-xs font-medium text-rose-600">
            {fieldErrors.phone}
        </p>
    )}
</div>

                                        <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
        Preferred study destination
    </label>

    <select
        name="country"
        value={formData.country}
        onChange={handleChange}
        onBlur={handleBlur}
        required
        className={getFieldClass(showFieldError("country"))}
    >
        <option value="">Select a country</option>
        <option value="Australia">Australia</option>
        <option value="Canada">Canada</option>
        <option value="UK">United Kingdom</option>
        <option value="USA">United States</option>
        <option value="Germany">Germany</option>
        <option value="China">China</option>
        <option value="Other">Other</option>
    </select>

    {showFieldError("country") && (
        <p className="mt-1.5 text-xs font-medium text-rose-600">
            {fieldErrors.country}
        </p>
    )}
</div>
                                    </div>

                                    <div className="mt-5">
                                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                                            Anything you'd like to discuss?
                                            <span className="ml-1 font-normal text-slate-400">
                                                (optional)
                                            </span>
                                        </label>

                                        <textarea
                                            name="message"
                                            value={formData.message}
                                            onChange={handleChange}
                                            rows={4}
                                            placeholder="Tell us about your study plans, concerns, or questions..."
                                            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                                        />
                                    </div>
                                </div>

                                {/* Date & time */}
                                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                                    <div className="mb-7">
                                        <p className="text-lg font-bold text-slate-950">
                                            Choose a date & time
                                        </p>

                                        <p className="mt-1 text-sm text-slate-500">
                                            Select a convenient time for your consultation.
                                        </p>
                                    </div>

                                    {/* Dates */}
<div className="mb-8">
    <p className="mb-3 text-sm font-bold text-slate-700">
        Available dates
    </p>

    {loadingAvailability ? (
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {Array.from({ length: 5 }).map((_, index) => (
                <div
                    key={index}
                    className="h-28 animate-pulse rounded-2xl bg-slate-100"
                />
            ))}
        </div>
    ) : availableDates.length > 0 ? (
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {availableDates.map((item) => {
                const date = parseLocalDate(item.date);
                const active = selectedDate === item.date;

                const hasAvailableSlots = item.slots.some(
                    (slot) => slot.status === "available"
                );

                return (
                    <button
                        type="button"
                        key={item.date}
                        disabled={!hasAvailableSlots}
                        onClick={() => handleDateSelect(item.date)}
                        className={`rounded-2xl border px-2 py-4 text-center transition ${
                            active
                                ? "border-indigo-600 bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                                : hasAvailableSlots
                                    ? "cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
                                    : "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 opacity-60"
                        }`}
                    >
                        <p className="text-xs font-semibold opacity-70">
                            {date.toLocaleDateString("en-US", {
                                weekday: "short",
                            })}
                        </p>

                        <p className="mt-1 text-xl font-black">
                            {date.getDate()}
                        </p>

                        <p className="mt-1 text-xs opacity-70">
                            {date.toLocaleDateString("en-US", {
                                month: "short",
                            })}
                        </p>
                    </button>
                );
            })}
        </div>
    ) : (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            No consultation dates are currently available.
        </p>
    )}
</div>

                                    {/* Time slots */}
<div>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-700">
            Available time
        </p>

        <p className="text-xs text-slate-400">
            Bangladesh Time (GMT+6)
        </p>
    </div>

    {loadingAvailability ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
                <div
                    key={index}
                    className="h-12 animate-pulse rounded-xl bg-slate-100"
                />
            ))}
        </div>
    ) : selectedDateSlots.length > 0 ? (
        <>
            
<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {selectedDateSlots.map((slot) => {
        const active =
            selectedTime === slot.startTime &&
            slot.status === "available";

        const booked = slot.status === "booked";
        const unavailable = slot.status !== "available";

        return (
            <button
                type="button"
                key={slot.startTime}
                disabled={unavailable}
                onClick={() => handleTimeSelect(slot.startTime)}
                aria-label={`${formatTime(slot.startTime)} - ${
                    booked ? "Booked" :
                    active ? "Selected" :
                    unavailable ? "Unavailable" : "Available"
                }`}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    active
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/10"
                        : booked
                            ? "cursor-not-allowed border-rose-200 bg-rose-50 text-rose-500"
                            : unavailable
                                ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                                : "cursor-pointer border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
                }`}
            >
                <span className="flex items-center justify-center gap-2">
                    <Clock3 size={15} />
                    <span>{formatTime(slot.startTime)}</span>

                    {active && (
                        <CheckCircle2
                            size={15}
                            className="text-indigo-600"
                        />
                    )}
                </span>

                {booked && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-rose-600">
                        Booked
                    </span>
                )}
            </button>
        );
    })}
</div>

<div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-500">
    <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full bg-white ring-1 ring-slate-300" />
        Available
    </div>

    <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
        Selected
    </div>

    <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
        Booked
    </div>
</div>
        </>
    ) : (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            Please select a date with available consultation slots.
        </p>
    )}
</div>
                                </div>
                            </div>

                            {/* ================================================= */}
                            {/* BOOKING SUMMARY */}
                            {/* ================================================= */}

                            <aside className="lg:sticky lg:top-24 lg:self-start">
                                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/40">
                                    {/* Summary header */}
                                    <div className="bg-slate-950 p-6">
                                        <p className="text-sm font-semibold text-indigo-300">
                                            Consultation summary
                                        </p>

                                        <h3 className="mt-2 text-2xl font-black text-white">
                                            You're almost there.
                                        </h3>
                                    </div>

                                    <div className="p-6">
                                        {/* Selected consultation */}
                                        <div className="rounded-2xl bg-slate-50 p-4">
                                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                                Consultation
                                            </p>

                                            <p className="mt-2 font-bold text-slate-900">
                                                {
                                                    consultationTypes.find(
                                                        (item) =>
                                                            item.id === consultationType
                                                    )?.title
                                                }
                                            </p>
                                        </div>

                                        <div className="my-5 space-y-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                                    <CalendarCheck size={18} />
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-400">
                                                        Date
                                                    </p>

                                                    <p className="mt-0.5 text-sm font-bold text-slate-800">
                                                        {formatBookingDate(selectedDate)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                                    <Clock3 size={18} />
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-400">
                                                        Time
                                                    </p>

                                                    <p className="mt-0.5 text-sm font-bold text-slate-800">
                                                        {selectedTime ? formatTime(selectedTime) : "Not selected"}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                                    <Video size={18} />
                                                </div>

                                                <div>
                                                    <p className="text-xs text-slate-400">
                                                        Meeting
                                                    </p>

                                                    <p className="mt-0.5 text-sm font-bold text-slate-800">
                                                        Online consultation
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="my-6 h-px bg-slate-200" />

                                        {/* Booking feedback */}
{bookingError && (
    <div
        role="alert"
        className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
    >
        {bookingError}
    </div>
)}

{bookingSuccess && (
    <div
        role="status"
        className="mb-4 flex gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm leading-6 text-green-700"
    >
        <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
        <span>{bookingSuccess}</span>
    </div>
)}

                                        {/* Submit */}
                                        <button
    type="submit"
    disabled={
    loadingAvailability ||
    bookingLoading ||
    !selectedSlot ||
    !isFormValid
}
    className="group flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-4 font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
>
    {bookingLoading ? (
        <>
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            Booking Consultation...
        </>
    ) : (
        <>
            Confirm Consultation
            <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
            />
        </>
    )}
</button>

                                        <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs leading-5 text-slate-400">
                                            <ShieldCheck size={14} />
                                            Your information is kept private and secure.
                                        </p>
                                    </div>
                                </div>

                                {/* Need help */}
<div className="group relative mt-5 overflow-hidden rounded-2xl bg-slate-950 px-6 py-10 sm:px-10 lg:py-12 shadow-sm transition-all duration-300 hover:shadow-lg">
    {/* Decorative glows */}
    <div className="pointer-events-none absolute -right-12 -top-16 h-32 w-32 rounded-full bg-sky-500/20 blur-2xl transition-all duration-500 group-hover:bg-sky-500/30" />

    <div className="pointer-events-none absolute -bottom-16 left-8 h-32 w-32 rounded-full bg-indigo-600/20 blur-2xl" />

    {/* Content */}
    <div className="relative flex items-start gap-3.5">
        {/* Icon */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-300 ring-1 ring-sky-400/10">
            <MessageCircleMore size={19} />
        </div>

        <div className="min-w-0">
            <p className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                Need help choosing?
            </p>

            <p className="mt-1 text-sm leading-5 text-slate-400">
                Chat with our support team before booking.
            </p>

            <a
                href="https://wa.me/8801XXXXXXXXX"
                target="_blank"
  rel="noopener noreferrer"
                className="group/link mt-3 inline-flex items-center gap-1 text-sm font-bold text-sky-400 transition-all hover:gap-2 hover:text-indigo-400"
            >
                Chat on WhatsApp

                <ArrowRight
                    size={14}
                    className="transition-transform duration-200 group-hover/link:translate-x-1"
                />
            </a>
        </div>
    </div>
</div>
                            </aside>
                        </div>
                    </form>
                </div>
            </section>

        </main>
    );
}