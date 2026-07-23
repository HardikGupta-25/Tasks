from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.tasks import router as task_router
from app.api.routes.groups import router as group_router
from app.database import Base, engine
from app.models.group import Group
from app.models.task import Task

app = FastAPI(title="Task Timeline API")

Base.metadata.create_all(bind=engine)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(task_router)
app.include_router(group_router)

@app.get("/")
def root():
    return {
        "message": "Task Timeline API is running!"
    }