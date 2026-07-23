from enum import Enum


class TaskStatus(str, Enum):

    NOT_STARTED = "Not Started"

    IN_PROGRESS = "In Progress"

    COMPLETED = "Completed"

    BLOCKED = "Blocked"


class TaskPriority(str, Enum):

    LOW = "Low"

    MEDIUM = "Medium"

    HIGH = "High"

    CRITICAL = "Critical"