from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.group import Group
from app.models.task import Task
from app.services.db_helpers import next_id


class GroupService:
    @staticmethod
    def get_all_groups(db: Session):
        return db.scalars(select(Group).order_by(Group.name)).all()

    @staticmethod
    def create_group(db: Session, group):
        new_group = Group(id=next_id(db, Group, "GROUP"), name=group.name.strip(), color=group.color)
        db.add(new_group)
        db.commit()
        db.refresh(new_group)
        return new_group

    @staticmethod
    def update_group(db: Session, group_id: str, group_update):
        group = db.get(Group, group_id)
        if group is None:
            return None
        for key, value in group_update.model_dump(exclude_unset=True).items():
            setattr(group, key, value.strip() if key == "name" else value)
        db.commit()
        db.refresh(group)
        return group

    @staticmethod
    def delete_group(db: Session, group_id: str):
        group = db.get(Group, group_id)
        if group is None:
            return False
        db.query(Task).filter(Task.group_id == group_id).update({Task.group_id: None})
        db.delete(group)
        db.commit()
        return True