import json
from pathlib import Path

from sqlalchemy import select

from app.database import Base, SessionLocal, engine
from app.models.group import Group
from app.models.task import Task

DATA_DIR = Path(__file__).resolve().parent / "app" / "data"


def load_records(filename: str):
    with (DATA_DIR / filename).open(encoding="utf-8") as file:
        return json.load(file)


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        for item in load_records("groups.json"):
            if db.get(Group, item["id"]) is None:
                db.add(Group(**item))
        db.flush()
        for item in load_records("tasks.json"):
            if db.get(Task, item["id"]) is None:
                db.add(Task(**item))
        db.commit()
        print("Imported JSON records into PostgreSQL.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
