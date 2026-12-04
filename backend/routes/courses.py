from flask import Blueprint, request, jsonify
from sqlalchemy import select
from models import db, Course, DEFAULT_HOLE_PARS
from routes.auth import token_required

courses_bp = Blueprint("courses", __name__, url_prefix="/api/courses")


@courses_bp.get("")
def list_courses():
    courses = db.session.scalars(select(Course).order_by(Course.name)).all()
    return jsonify([c.to_dict() for c in courses]), 200


@courses_bp.get("/<int:course_id>")
def get_course(course_id: int):
    course = db.session.get(Course, course_id)
    if not course:
        return jsonify({"error": "Course not found"}), 404
    return jsonify(course.to_dict()), 200


@courses_bp.post("")
@token_required
def create_course(current_user):
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"error": "Course name is required."}), 400

    existing = db.session.scalars(select(Course).where(Course.name == name)).first()
    if existing:
        return jsonify({"error": "A course with this name already exists."}), 409

    raw_hole_pars = data.get("hole_pars") or list(DEFAULT_HOLE_PARS)
    if not isinstance(raw_hole_pars, list) or len(raw_hole_pars) != 18:
        return jsonify({"error": "hole_pars must be a list of 18 integers."}), 400

    try:
        hole_pars = [int(p) for p in raw_hole_pars]
        if any(p < 3 or p > 6 for p in hole_pars):
            return jsonify({"error": "Each hole par must be between 3 and 6."}), 400

        par = sum(hole_pars)
        default_fw = sum(1 for p in hole_pars if p >= 4)
        total_fairways = int(data.get("total_fairways", default_fw))
        course_rating = float(data["course_rating"]) if data.get("course_rating") not in (None, "") else None
        slope_rating = int(data["slope_rating"]) if data.get("slope_rating") not in (None, "") else None
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid numeric values for course parameters."}), 400

    course = Course(
        name=name,
        par=par,
        hole_pars=hole_pars,
        total_fairways=total_fairways,
        course_rating=course_rating,
        slope_rating=slope_rating,
    )
    db.session.add(course)
    db.session.commit()
    return jsonify(course.to_dict()), 201