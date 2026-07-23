from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.task import Task
from app.schemas.task import TaskCreate, TaskUpdate
from app.services.db_helpers import next_id


class TaskService:
    @staticmethod
    def _get(db: Session, task_id: str):
        return db.get(Task, task_id)

    @staticmethod
    def get_all_tasks(db: Session):
        return db.scalars(select(Task).order_by(Task.start_date, Task.created_at)).all()

    @staticmethod
    def get_task(db: Session, task_id: str):
        return TaskService._get(db, task_id)

    @staticmethod
    def create_task(db: Session, task: TaskCreate):
        dependencies = list(dict.fromkeys(task.dependencies or []))
        existing_ids = set(db.scalars(select(Task.id)).all())
        if any(dependency not in existing_ids for dependency in dependencies):
            raise ValueError("A task can only depend on an existing task.")

        new_task = Task(
            id=next_id(db, Task, "TASK"),
            title=task.title.strip(),
            description=task.description,
            start_date=task.start_date,
            end_date=task.end_date,
            assignee=task.assignee or "Unassigned",
            priority=task.priority.value if task.priority else "Medium",
            color=task.color or "#6D6AF0",
            group_id=task.group_id,
            labels=task.labels or [],
            dependencies=dependencies,
            is_milestone=bool(task.is_milestone),
            status="Not Started",
            progress=0,
        )
        db.add(new_task)
        db.commit()
        db.refresh(new_task)
        return new_task

    @staticmethod
    def _ensure_dependencies_complete(db: Session, task: Task, dependency_ids=None):
        ids = dependency_ids if dependency_ids is not None else task.dependencies
        dependencies = db.scalars(select(Task).where(Task.id.in_(ids or []))).all()
        unfinished = [dependency.title for dependency in dependencies if dependency.status != "Completed"]
        if unfinished:
            raise ValueError(f'Finish {", ".join(unfinished)} before completing "{task.title}".')

    @staticmethod
    def update_task(db: Session, task_id: str, task_update: TaskUpdate):
        task = TaskService._get(db, task_id)
        if task is None:
            return None

        update_data = task_update.model_dump(exclude_unset=True, mode="json")
        final_dependencies = task.dependencies
        if "dependencies" in update_data:
            dependencies = list(dict.fromkeys(update_data["dependencies"] or []))
            existing_ids = set(db.scalars(select(Task.id)).all())
            if task_id in dependencies or any(dependency not in existing_ids for dependency in dependencies):
                raise ValueError("Dependencies must reference existing tasks and cannot include the task itself.")
            update_data["dependencies"] = dependencies
            final_dependencies = dependencies
        if update_data.get("status") == "Completed":
            TaskService._ensure_dependencies_complete(db, task, final_dependencies)
        for key, value in update_data.items():
            setattr(task, key, value)
        if task.status == "Completed":
            task.progress = 100
        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def delete_task(db: Session, task_id: str):
        task = TaskService._get(db, task_id)
        if task is None:
            return False
        dependents = db.scalars(select(Task).where(Task.dependencies.contains([task_id]))).all()
        for dependent in dependents:
            dependent.dependencies = [item for item in dependent.dependencies if item != task_id]
        db.delete(task)
        db.commit()
        return True

    @staticmethod
    def move_task(db: Session, task_id: str, move):
        task = TaskService._get(db, task_id)
        if task is None:
            return None
        task.start_date, task.end_date = move.start_date, move.end_date
        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def resize_task(db: Session, task_id: str, resize):
        task = TaskService._get(db, task_id)
        if task is None:
            return None
        if resize.end_date < task.start_date:
            raise ValueError("End date cannot be before start date.")
        task.end_date = resize.end_date
        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def update_progress(db: Session, task_id: str, progress):
        task = TaskService._get(db, task_id)
        if task is None:
            return None
        if progress.progress == 100:
            TaskService._ensure_dependencies_complete(db, task)
            task.status = "Completed"
        elif task.status == "Completed":
            task.status = "In Progress" if progress.progress else "Not Started"
        task.progress = progress.progress
        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def add_dependency(db: Session, task_id: str, dependency):
        task = TaskService._get(db, task_id)
        dependency_task = TaskService._get(db, dependency.depends_on)
        if task is None or dependency_task is None:
            return None
        if task_id == dependency.depends_on:
            raise ValueError("A task cannot depend on itself.")
        if dependency.depends_on not in (task.dependencies or []):
            task.dependencies = [*task.dependencies, dependency.depends_on]
        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def remove_dependency(db: Session, task_id: str, dependency_id: str):
        task = TaskService._get(db, task_id)
        if task is None:
            return None
        task.dependencies = [item for item in task.dependencies if item != dependency_id]
        db.commit()
        db.refresh(task)
        return task