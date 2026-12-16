from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
load_dotenv()


from fastapi import APIRouter, FastAPI
from api.auth.router import router as auth_router
from api.profile import router as profile_router
from api.scholarships import router as scholarships_router
from api.admin_scholarships import router as admin_scholarships_router
from api.student_documents import router as student_documents_router
from api.matching_routes import router as matching_router
from api.chatbot.chatbot import router as chatbot_router
from api.admin_crawler import router as admin_crawler_router
from api.notifications import router as notifications_router
from api.consultations.consultations import router as consultations_router

from database.connection import get_db_connection




app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["https://www.myscholarx.com",
        "https://myscholarx.com","http://localhost:5173","https://scholarx-web.vercel.app"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

home_router = APIRouter(tags=["Health Check"])
@home_router.get("/")
async def home_check():
    return {
        "status": "healthy",
        "message": "FastAPI application is running successfully. For API documentation and testing is available at /docs"
    }

@app.get("/test-db")
def test_database():
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("SELECT 1")
        result = cursor.fetchone()

        cursor.close()
        connection.close()

        return {
            "status": "success",
            "database": "connected",
            "result": result
        }

    except Exception as e:
        return {
            "status": "error",
            "database": "connection_failed",
            "error": str(e)
        }


app.include_router(home_router)

app.include_router(auth_router)

app.include_router(profile_router)

app.include_router(student_documents_router)

app.include_router(scholarships_router)

app.include_router(admin_scholarships_router)

app.include_router(matching_router)

app.include_router(chatbot_router)

app.include_router(admin_crawler_router)

app.include_router(notifications_router)

app.include_router(consultations_router)