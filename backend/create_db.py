from app.database import Base, engine

# Import models
from app.models.task import Task
from app.models.group import Group

Base.metadata.create_all(bind=engine)

print("Database tables created!")