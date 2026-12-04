from datetime import date
from flask import Blueprint, request, jsonify
from sqlalchemy import select
from models import db, Round, Course, User
from routes.auth import token_required

rounds_bp = Blueprint("rounds", __name__, url_prefix="/api/rounds")


def parse_and_validate_round(data: dict, existing_round: Round | None = None):
    course_id = data.get("course_id", existing_round.course_id if existing_round else None)
    course = db.session.get(Course, course_id) if course_id is not None else None
    if not course:
        return None, "Valid course_id is required."

    raw_date = data.get("date", existing_round.date.isoformat() if existing_round else None)
    try:
        parsed_date = date.fromisoformat(raw_date)
    except (TypeError, ValueError):
        return None, "Valid date in YYYY-MM-DD format is required."

    raw_scores = data.get("hole_scores", existing_round.hole_scores if existing_round else None)
    if not isinstance(raw_scores, list) or len(raw_scores) != 18:
        return None, "hole_scores must be a list of 18 hole scores."

    try:
        hole_scores = [int(s) for s in raw_scores]
        if any(s < 1 or s > 15 for s in hole_scores):
            return None, "Each hole score must be between 1 and 15."
        total_score = sum(hole_scores)

        def parse_opt_int(key, default=None):
            val = data.get(key, default)
            if val in (None, ""):
                return None
            return int(val)

        fairways_hit = parse_opt_int("fairways_hit", existing_round.fairways_hit if existing_round else None)
        if fairways_hit is not None and not (0 <= fairways_hit <= course.total_fairways):
            return None, f"fairways_hit must be between 0 and {course.total_fairways}."

        gir = parse_opt_int("greens_in_regulation", existing_round.greens_in_regulation if existing_round else None)
        if gir is not None and not (0 <= gir <= 18):
            return None, "greens_in_regulation must be between 0 and 18."

        total_putts = parse_opt_int("total_putts", existing_round.total_putts if existing_round else None)
        if total_putts is not None and not (0 <= total_putts <= 90):
            return None, "total_putts must be between 0 and 90."

        ud_made = parse_opt_int("up_and_downs_made", existing_round.up_and_downs_made if existing_round else None)
        ud_att = parse_opt_int("up_and_downs_attempts", existing_round.up_and_downs_attempts if existing_round else None)
        if ud_made is not None and ud_att is not None and ud_made > ud_att:
            return None, "up_and_downs_made cannot exceed up_and_downs_attempts."
        if (ud_made is not None and ud_made < 0) or (ud_att is not None and not (0 <= ud_att <= 18)):
            return None, "Invalid up_and_downs values."

        ss_made = parse_opt_int("sand_saves_made", existing_round.sand_saves_made if existing_round else None)
        ss_att = parse_opt_int("sand_saves_attempts", existing_round.sand_saves_attempts if existing_round else None)
        if ss_made is not None and ss_att is not None and ss_made > ss_att:
            return None, "sand_saves_made cannot exceed sand_saves_attempts."
        if (ss_made is not None and ss_made < 0) or (ss_att is not None and not (0 <= ss_att <= 18)):
            return None, "Invalid sand_saves values."

        penalties = parse_opt_int("penalties", existing_round.penalties if existing_round else 0)
        penalties = 0 if penalties is None else penalties
        if penalties < 0:
            return None, "penalties cannot be negative."
    except (ValueError, TypeError):
        return None, "Numeric fields contain invalid values."

    tees = data.get("tees", existing_round.tees if existing_round else None)
    tees = tees.strip() if isinstance(tees, str) and tees.strip() else None

    notes = data.get("notes", existing_round.notes if existing_round else None)
    notes = notes.strip() if isinstance(notes, str) and notes.strip() else None

    return {
        "course_id": course.id,
        "date": parsed_date,
        "tees": tees,
        "hole_scores": hole_scores,
        "total_score": total_score,
        "fairways_hit": fairways_hit,
        "greens_in_regulation": gir,
        "total_putts": total_putts,
        "up_and_downs_made": ud_made,
        "up_and_downs_attempts": ud_att,
        "sand_saves_made": ss_made,
        "sand_saves_attempts": ss_att,
        "penalties": penalties,
        "notes": notes,
    }, None


@rounds_bp.get("")
@token_required
def list_rounds(current_user: User):
    stmt = (
        select(Round)
        .where(Round.user_id == current_user.id)
        .order_by(Round.date.desc(), Round.id.desc())
    )
    rounds = db.session.scalars(stmt).all()
    return jsonify([r.to_dict() for r in rounds]), 200


@rounds_bp.post("")
@token_required
def create_round(current_user: User):
    data = request.get_json(silent=True) or {}
    validated, error = parse_and_validate_round(data)
    if error:
        return jsonify({"error": error}), 400

    new_round = Round(user_id=current_user.id, **validated)
    db.session.add(new_round)
    db.session.commit()
    return jsonify(new_round.to_dict()), 201


@rounds_bp.get("/<int:round_id>")
@token_required
def get_round(current_user: User, round_id: int):
    round_obj = db.session.get(Round, round_id)
    if not round_obj or round_obj.user_id != current_user.id:
        return jsonify({"error": "Round not found"}), 404
    return jsonify(round_obj.to_dict()), 200


@rounds_bp.put("/<int:round_id>")
@token_required
def update_round(current_user: User, round_id: int):
    round_obj = db.session.get(Round, round_id)
    if not round_obj or round_obj.user_id != current_user.id:
        return jsonify({"error": "Round not found"}), 404

    data = request.get_json(silent=True) or {}
    validated, error = parse_and_validate_round(data, existing_round=round_obj)
    if error:
        return jsonify({"error": error}), 400

    for key, value in validated.items():
        setattr(round_obj, key, value)

    db.session.commit()
    return jsonify(round_obj.to_dict()), 200


@rounds_bp.delete("/<int:round_id>")
@token_required
def delete_round(current_user: User, round_id: int):
    round_obj = db.session.get(Round, round_id)
    if not round_obj or round_obj.user_id != current_user.id:
        return jsonify({"error": "Round not found"}), 404

    db.session.delete(round_obj)
    db.session.commit()
    return "", 204