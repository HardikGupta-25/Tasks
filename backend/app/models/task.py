from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Task(Base):
	__tablename__ = "tasks"

	id: Mapped[str] = mapped_column(String(32), primary_key=True)
	title: Mapped[str] = mapped_column(String(100), nullable=False)
	description: Mapped[str | None] = mapped_column(Text, nullable=True)
	assignee: Mapped[str] = mapped_column(String(100), default="Unassigned", nullable=False)
	start_date: Mapped[date] = mapped_column(Date, nullable=False)
	end_date: Mapped[date] = mapped_column(Date, nullable=False)
	status: Mapped[str] = mapped_column(String(30), nullable=False, default="Not Started")
	priority: Mapped[str] = mapped_column(String(20), nullable=False, default="Medium")
	progress: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
	color: Mapped[str] = mapped_column(String(20), nullable=False, default="#6D6AF0")
	group_id: Mapped[str | None] = mapped_column(ForeignKey("groups.id", ondelete="SET NULL"), nullable=True)
	labels: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
	dependencies: Mapped[list] = mapped_column(JSONB, nullable=False, default=list)
	is_milestone: Mapped[bool] = mapped_column(nullable=False, default=False)
	created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)
	updated_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
