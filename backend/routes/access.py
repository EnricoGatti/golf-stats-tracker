from flask import Blueprint, request, jsonify
from sqlalchemy import select
from models import db, User, Player, CoachPlayer
from routes.auth import token_required, player_required

access_bp = Blueprint("access", __name__, url_prefix="/api/access")

@access_bp.get("")
@token_required
def list_access(current_user: User):
    if current_user.role == "player":
        stmt = (
            select(CoachPlayer)
            .where(CoachPlayer.player_id == current_user.id)
            .order_by(CoachPlayer.updated_at.desc())
        )
        links = db.session.scalars(stmt).all()
        pending = [l.to_dict() for l in links if l.status == "pending"]
        active_coaches = [l.to_dict() for l in links if l.status == "active"]
        return jsonify({
            "role": "player",
            "unread_count": len(pending),
            "pending_requests": pending,
            "active_coaches": active_coaches,
        }), 200

    if current_user.role == "coach":
        stmt = (
            select(CoachPlayer)
            .where(CoachPlayer.coach_id == current_user.id)
            .order_by(CoachPlayer.updated_at.desc())
        )
        links = db.session.scalars(stmt).all()
        items = [l.to_dict() for l in links]
        pending_count = sum(1 for l in links if l.status == "pending")
        return jsonify({
            "role": "coach",
            "unread_count": pending_count,
            "requests": items,
        }), 200

    return jsonify({"role": current_user.role, "unread_count": 0}), 200

@access_bp.post("/requests/<int:link_id>/respond")
@player_required
def respond_to_request(current_player: Player, link_id: int):
    link = db.session.get(CoachPlayer, link_id)
    if not link or link.player_id != current_player.id:
        return jsonify({"error": "Coaching request not found."}), 404

    if link.status != "pending":
        return jsonify({"error": "This request has already been processed."}), 400

    data = request.get_json(silent=True) or {}
    action = (data.get("action") or "").strip().lower()
    if action not in ("accept", "decline"):
        return jsonify({"error": "Action must be 'accept' or 'decline'."}), 400

    link.status = "active" if action == "accept" else "declined"
    db.session.commit()
    return jsonify(link.to_dict()), 200

@access_bp.delete("/coaches/<int:coach_id>")
@player_required
def revoke_coach_access(current_player: Player, coach_id: int):
    stmt = select(CoachPlayer).where(
        CoachPlayer.player_id == current_player.id,
        CoachPlayer.coach_id == coach_id,
    )
    link = db.session.scalars(stmt).first()
    if not link:
        return jsonify({"error": "Coach association not found."}), 404

    db.session.delete(link)
    db.session.commit()
    return "", 204