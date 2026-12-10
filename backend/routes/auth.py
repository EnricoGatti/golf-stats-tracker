from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import Blueprint, request, jsonify, current_app
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy import select
from models import db, User, Player, Coach, CoachInvite

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

def generate_token(user_id: int) -> str:
    payload = {
        "sub": str(user_id),
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Missing or invalid Authorization header"}), 401

        token = auth_header.split(" ", 1)[1].strip()
        try:
            payload = jwt.decode(
                token, current_app.config["SECRET_KEY"], algorithms=["HS256"]
            )
            user_id = int(payload["sub"])
        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError, ValueError):
            return jsonify({"error": "Invalid or expired token"}), 401

        current_user = db.session.get(User, user_id)
        if not current_user:
            return jsonify({"error": "User not found"}), 401

        return f(current_user, *args, **kwargs)

    return decorated

def player_required(f):
    @wraps(f)
    @token_required
    def decorated(current_user: User, *args, **kwargs):
        if current_user.role != "player" or not isinstance(current_user, Player):
            return jsonify({"error": "Player privileges required"}), 403
        return f(current_user, *args, **kwargs)

    return decorated

def coach_required(f):
    @wraps(f)
    @token_required
    def decorated(current_user: User, *args, **kwargs):
        if current_user.role != "coach" or not isinstance(current_user, Coach):
            return jsonify({"error": "Coach privileges required"}), 403
        return f(current_user, *args, **kwargs)

    return decorated

@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    confirm_password = data.get("confirm_password") or ""
    home_club = (data.get("home_club") or "").strip() or None
    invite_token = (data.get("invite_token") or "").strip() or None
    certification = (data.get("certification") or "").strip() or None

    if not username:
        return jsonify({"error": "Username is required."}), 400
    if not email:
        return jsonify({"error": "Email is required."}), 400
    if not password:
        return jsonify({"error": "Password is required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password has to be at least 6 chars long."}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    existing_username = db.session.scalars(
        select(User).where(User.username == username)
    ).first()
    if existing_username:
        return jsonify({"error": "Username already registered."}), 409

    existing_email = db.session.scalars(
        select(User).where(User.email == email)
    ).first()
    if existing_email:
        return jsonify({"error": "Email already registered."}), 409

    invite_record = None
    if invite_token:
        invite_record = db.session.scalars(
            select(CoachInvite).where(CoachInvite.token == invite_token)
        ).first()
        if not invite_record:
            return jsonify({"error": "Invalid coach invitation token."}), 403

        valid, reason = invite_record.is_valid(target_email=email)
        if not valid:
            return jsonify({"error": reason}), 403

        new_user = Coach(
            username=username,
            email=email,
            password_hash=generate_password_hash(password),
            home_club=home_club,
            certification=certification,
        )
    else:
        new_user = Player(
            username=username,
            email=email,
            password_hash=generate_password_hash(password),
            home_club=home_club,
        )

    db.session.add(new_user)
    db.session.flush()

    if invite_record:
        invite_record.used_by_user_id = new_user.id
        invite_record.used_at = datetime.now(timezone.utc)

    db.session.commit()

    token = generate_token(new_user.id)
    return jsonify({"token": token, "user": new_user.to_dict()}), 201

@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    user = db.session.scalars(select(User).where(User.email == email)).first()
    if not user:
        return jsonify({"error": "Invalid user."}), 401
    if not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Wrong password."}), 401

    token = generate_token(user.id)
    return jsonify({"token": token, "user": user.to_dict()}), 200

@auth_bp.get("/me")
@token_required
def get_me(current_user: User):
    return jsonify({"user": current_user.to_dict()}), 200