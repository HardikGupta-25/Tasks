from fastapi import FastAPI
from routes import router

app = FastAPI(title="Library Management System")

app.include_router(router)