from datetime import datetime, date, timezone
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import ForeignKey, String, Integer, Float, Date, DateTime, Text, JSON, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from sqlalchemy import MetaData

convention = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}
db = SQLAlchemy(metadata=MetaData(naming_convention=convention))

DEFAULT_HOLE_PARS = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5]


class User(db.Model):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    home_club: Mapped[str | None] = mapped_column(String(120), nullable=True)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    __mapper_args__ = {
        "polymorphic_identity": "user",
        "polymorphic_on": role,
    }

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "home_club": self.home_club,
            "role": self.role,
            "created_at": self.created_at.isoformat(),
        }


class Player(User):
    __tablename__ = "players"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)

    rounds: Mapped[list["Round"]] = relationship(
        back_populates="player", cascade="all, delete-orphan"
    )
    coach_links: Mapped[list["CoachPlayer"]] = relationship(
        back_populates="player", cascade="all, delete-orphan"
    )

    __mapper_args__ = {
        "polymorphic_identity": "player",
    }


class Coach(User):
    __tablename__ = "coaches"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    certification: Mapped[str | None] = mapped_column(String(80), nullable=True)

    athlete_links: Mapped[list["CoachPlayer"]] = relationship(
        back_populates="coach", cascade="all, delete-orphan"
    )

    __mapper_args__ = {
        "polymorphic_identity": "coach",
    }

    def to_dict(self) -> dict:
        base = super().to_dict()
        base["certification"] = self.certification
        return base


class CoachInvite(db.Model):
    __tablename__ = "coach_invites"

    id: Mapped[int] = mapped_column(primary_key=True)
    token: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    email: Mapped[str | None] = mapped_column(String(120), nullable=True)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    used_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    used_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    def is_valid(self, target_email: str | None = None) -> tuple[bool, str | None]:
        if self.used_at is not None:
            return False, "This invitation token has already been used."
        if self.expires_at is not None:
            now = datetime.now(timezone.utc)
            exp = (
                self.expires_at.replace(tzinfo=timezone.utc)
                if self.expires_at.tzinfo is None
                else self.expires_at
            )
            if now > exp:
                return False, "This invitation token has expired."
        if self.email and target_email and self.email.lower() != target_email.lower():
            return False, "This invitation token is restricted to a different email address."
        return True, None


class CoachPlayer(db.Model):
    __tablename__ = "coach_players"
    __table_args__ = (
        UniqueConstraint("coach_id", "player_id", name="uq_coach_player"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    coach_id: Mapped[int] = mapped_column(ForeignKey("coaches.user_id"), nullable=False)
    player_id: Mapped[int] = mapped_column(ForeignKey("players.user_id"), nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    coach: Mapped["Coach"] = relationship(back_populates="athlete_links")
    player: Mapped["Player"] = relationship(back_populates="coach_links")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "coach_id": self.coach_id,
            "coach_username": self.coach.username if self.coach else None,
            "coach_home_club": self.coach.home_club if self.coach else None,
            "coach_certification": self.coach.certification if self.coach else None,
            "player_id": self.player_id,
            "player_username": self.player.username if self.player else None,
            "player_home_club": self.player.home_club if self.player else None,
            "status": self.status,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }


class Course(db.Model):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    par: Mapped[int] = mapped_column(Integer, default=72, nullable=False)
    hole_pars: Mapped[list[int]] = mapped_column(
        JSON, default=lambda: list(DEFAULT_HOLE_PARS), nullable=False
    )
    total_fairways: Mapped[int] = mapped_column(Integer, default=14, nullable=False)
    course_rating: Mapped[float | None] = mapped_column(Float, nullable=True)
    slope_rating: Mapped[int | None] = mapped_column(Integer, nullable=True)

    rounds: Mapped[list["Round"]] = relationship(back_populates="course")

    def to_dict(self) -> dict:
        pars = (
            self.hole_pars
            if self.hole_pars and len(self.hole_pars) == 18
            else list(DEFAULT_HOLE_PARS)
        )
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
    player_id: Mapped[int] = mapped_column(ForeignKey("players.user_id"), nullable=False)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id"), nullable=False)
    date: Mapped[date] = mapped_column(Date, nullable=False)
    tees: Mapped[str | None] = mapped_column(String(30), nullable=True)
    hole_scores: Mapped[list[int]] = mapped_column(
        JSON, default=lambda: list(DEFAULT_HOLE_PARS), nullable=False
    )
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

    player: Mapped["Player"] = relationship(back_populates="rounds")
    course: Mapped["Course"] = relationship(back_populates="rounds")

    def to_dict(self) -> dict:
        course_par = self.course.par if self.course else 72
        scores = (
            self.hole_scores
            if self.hole_scores and len(self.hole_scores) == 18
            else None
        )
        return {
            "id": self.id,
            "user_id": self.player_id,
            "player_id": self.player_id,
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