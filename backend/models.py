from datetime import datetime, date, timezone
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import ForeignKey, String, Integer, Float, Date, DateTime, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

db = SQLAlchemy()

DEFAULT_HOLE_PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5]

class User(db.Model):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    rounds: Mapped[list["Round"]] = relationship(back_populates="player", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "created_at": self.created_at.isoformat(),
        }

class Course(db.Model):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    par: Mapped[int] = mapped_column(Integer, default=72, nullable=False)
    hole_pars: Mapped[list[int]] = mapped_column(JSON, default=lambda: list(DEFAULT_HOLE_PARS), nullable=False)
    total_fairways: Mapped[int] = mapped_column(Integer, default=14, nullable=False)
    course_rating: Mapped[float | None] = mapped_column(Float, nullable=True)
    slope_rating: Mapped[int | None] = mapped_column(Integer, nullable=True)

    rounds: Mapped[list["Round"]] = relationship(back_populates="course")

    def to_dict(self) -> dict:
        pars = self.hole_pars if self.hole_pars and len(self.hole_pars) == 18 else list(DEFAULT_HOLE_PARS)
        return {
            "id": self.id,
            "name": self.name,
            "par": sum(pars),
            "hole_pars": pars,
            "total_fairways": self.total_fairways,
            "course_rating": self.course_rating,
            "slope_rating": self.slope_rating,
        }

class Round(db.Model):
    __tablename__ = "rounds"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id"), nullable=False)
    date: Mapped[date] = mapped_column(Date, nullable=False)
    tees: Mapped[str | None] = mapped_column(String(30), nullable=True)
    hole_scores: Mapped[list[int]] = mapped_column(JSON, default=lambda: list(DEFAULT_HOLE_PARS), nullable=False)
    total_score: Mapped[int] = mapped_column(Integer, nullable=False)
    fairways_hit: Mapped[int | None] = mapped_column(Integer, nullable=True)
    greens_in_regulation: Mapped[int | None] = mapped_column(Integer, nullable=True)
    total_putts: Mapped[int | None] = mapped_column(Integer, nullable=True)
    up_and_downs_made: Mapped[int | None] = mapped_column(Integer, nullable=True)
    up_and_downs_attempts: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sand_saves_made: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sand_saves_attempts: Mapped[int | None] = mapped_column(Integer, nullable=True)
    penalties: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    player: Mapped["User"] = relationship(back_populates="rounds")
    course: Mapped["Course"] = relationship(back_populates="rounds")

    def to_dict(self) -> dict:
        course_par = self.course.par if self.course else 72
        scores = self.hole_scores if self.hole_scores and len(self.hole_scores) == 18 else None
        return {
            "id": self.id,
            "user_id": self.user_id,
            "course_id": self.course_id,
            "course_name": self.course.name if self.course else None,
            "course_par": course_par,
            "course_hole_pars": self.course.hole_pars if self.course else list(DEFAULT_HOLE_PARS),
            "total_fairways": self.course.total_fairways if self.course else 14,
            "date": self.date.isoformat(),
            "tees": self.tees,
            "hole_scores": scores,
            "total_score": self.total_score,
            "score_to_par": self.total_score - course_par,
            "fairways_hit": self.fairways_hit,
            "greens_in_regulation": self.greens_in_regulation,
            "total_putts": self.total_putts,
            "up_and_downs_made": self.up_and_downs_made,
            "up_and_downs_attempts": self.up_and_downs_attempts,
            "sand_saves_made": self.sand_saves_made,
            "sand_saves_attempts": self.sand_saves_attempts,
            "penalties": self.penalties,
            "notes": self.notes,
        }