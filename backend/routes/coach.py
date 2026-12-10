from datetime import date
from flask import Blueprint, request, jsonify
from sqlalchemy import select
from models import db, Player, Coach, CoachPlayer, Round
from routes.auth import coach_required
from routes.stats import compute_player_summary

coach_bp = Blueprint("coach", __name__, url_prefix="/api/coach")

def get_active_link(coach_id: int, player_id: int) -> CoachPlayer | None:
    stmt = select(CoachPlayer).where(
        CoachPlayer.coach_id == coach_id,
        CoachPlayer.player_id == player_id,
        CoachPlayer.status == "active",
    )
    return db.session.scalars(stmt).first()

@coach_bp.get("/players/search")
@coach_required
def search_players(current_coach: Coach):
    q = (request.args.get("q") or "").strip()
    club = (request.args.get("club") or "").strip()

    stmt = select(Player).order_by(Player.username.asc())
    if q:
        stmt = stmt.where(Player.username.ilike(f"%{q}%"))
    if club:
        stmt = stmt.where(Player.home_club.ilike(f"%{club}%"))

    players = db.session.scalars(stmt.limit(25)).all()

    existing_links = db.session.scalars(
        select(CoachPlayer).where(CoachPlayer.coach_id == current_coach.id)
    ).all()
    link_by_player = {l.player_id: l for l in existing_links}

    results = []
    for p in players:
        link = link_by_player.get(p.id)
        results.append({
            "id": p.id,
            "username": p.username,
            "home_club": p.home_club,
            "link_status": link.status if link else "none",
            "link_id": link.id if link else None,
        })

    return jsonify(results), 200

@coach_bp.post("/requests")
@coach_required
def send_coaching_request(current_coach: Coach):
    data = request.get_json(silent=True) or {}
    player_id = data.get("player_id")
    if not isinstance(player_id, int):
        return jsonify({"error": "Valid integer player_id is required."}), 400

    target_player = db.session.get(Player, player_id)
    if not target_player:
        return jsonify({"error": "Player not found."}), 404

    existing = db.session.scalars(
        select(CoachPlayer).where(
            CoachPlayer.coach_id == current_coach.id,
            CoachPlayer.player_id == player_id,
        )
    ).first()

    if existing:
        if existing.status == "active":
            return jsonify({"error": "Player is already in your active roster."}), 409
        if existing.status == "pending":
            return jsonify({"error": "A coaching request is already pending for this player."}), 409
        # Re-open a previously declined request
        existing.status = "pending"
        db.session.commit()
        return jsonify(existing.to_dict()), 200

    new_link = CoachPlayer(
        coach_id=current_coach.id,
        player_id=player_id,
        status="pending",
    )
    db.session.add(new_link)
    db.session.commit()
    return jsonify(new_link.to_dict()), 201

@coach_bp.get("/athletes")
@coach_required
def list_active_athletes(current_coach: Coach):
    stmt = (
        select(CoachPlayer)
        .where(
            CoachPlayer.coach_id == current_coach.id,
            CoachPlayer.status == "active",
        )
        .order_by(CoachPlayer.updated_at.desc())
    )
    links = db.session.scalars(stmt).all()

    roster = []
    for link in links:
        player = link.player
        summary = compute_player_summary(player.id)
        roster.append({
            "link_id": link.id,
            "player": player.to_dict(),
            "stats_preview": {
                "total_rounds": summary["total_rounds"],
                "scoring_average": summary["scoring_average"],
                "avg_score_to_par": summary["avg_score_to_par"],
                "fir_percentage": summary["fir_percentage"],
                "gir_percentage": summary["gir_percentage"],
                "putts_per_round": summary["putts_per_round"],
            },
        })

    return jsonify(roster), 200

@coach_bp.delete("/athletes/<int:player_id>")
@coach_required
def remove_athlete(current_coach: Coach, player_id: int):
    link = get_active_link(current_coach.id, player_id)
    if not link:
        return jsonify({"error": "Active athlete link not found."}), 404

    db.session.delete(link)
    db.session.commit()
    return "", 204

@coach_bp.get("/athletes/<int:player_id>/dashboard")
@coach_required
def get_athlete_dashboard(current_coach: Coach, player_id: int):
    link = get_active_link(current_coach.id, player_id)
    if not link:
        return jsonify({"error": "You are not authorized to view this athlete's data."}), 403

    player = link.player
    summary = compute_player_summary(player.id)

    current_year = date.today().year
    season_start = date(current_year, 1, 1)
    season_end = date(current_year, 12, 31)

    rounds = db.session.scalars(
        select(Round)
        .where(
            Round.player_id == player.id,
            Round.date >= season_start,
            Round.date <= season_end,
        )
        .order_by(Round.date.desc(), Round.id.desc())
    ).all()

    return jsonify({
        "athlete": player.to_dict(),
        "stats": summary,
        "rounds": [r.to_dict() for r in rounds],
    }), 200

@coach_bp.get("/compare")
@coach_required
def compare_athletes(current_coach: Coach):
    raw_ids = (request.args.get("player_ids") or "").strip()
    if not raw_ids:
        return jsonify({"error": "player_ids query parameter is required (e.g. ?player_ids=1,2)."}), 400

    try:
        player_ids = list(dict.fromkeys(int(x.strip()) for x in raw_ids.split(",") if x.strip()))
    except ValueError:
        return jsonify({"error": "player_ids must be comma-separated integers."}), 400

    if len(player_ids) < 2:
        return jsonify({"error": "Select at least 2 athletes to compare."}), 400

    current_year = date.today().year
    season_start = date(current_year, 1, 1)
    season_end = date(current_year, 12, 31)

    athletes_data = []
    for pid in player_ids:
        link = get_active_link(current_coach.id, pid)
        if not link:
            return jsonify({"error": f"Not authorized to compare athlete id {pid}."}), 403

        player = link.player
        rounds = db.session.scalars(
            select(Round)
            .where(
                Round.player_id == player.id,
                Round.date >= season_start,
                Round.date <= season_end,
            )
            .order_by(Round.date.asc(), Round.id.asc())
        ).all()

        series = []
        for idx, r in enumerate(rounds, start=1):
            fir_pct = (
                round((r.fairways_hit / r.course.total_fairways) * 100, 1)
                if r.fairways_hit is not None and r.course.total_fairways > 0
                else None
            )
            gir_pct = (
                round((r.greens_in_regulation / 18) * 100, 1)
                if r.greens_in_regulation is not None
                else None
            )
            scrambling_pct = (
                round((r.up_and_downs_made / r.up_and_downs_attempts) * 100, 1)
                if r.up_and_downs_made is not None and r.up_and_downs_attempts and r.up_and_downs_attempts > 0
                else None
            )
            series.append({
                "round_number": idx,
                "date": r.date.isoformat(),
                "course_name": r.course.name,
                "total_score": r.total_score,
                "score_to_par": r.total_score - r.course.par,
                "gir": r.greens_in_regulation,
                "gir_percentage": gir_pct,
                "fir_percentage": fir_pct,
                "total_putts": r.total_putts,
                "scrambling_percentage": scrambling_pct,
                "penalties": r.penalties,
            })

        athletes_data.append({
            "id": player.id,
            "username": player.username,
            "home_club": player.home_club,
            "summary": compute_player_summary(player.id),
            "rounds_series": series,
        })

    return jsonify({"athletes": athletes_data}), 200