from datetime import date
from flask import Blueprint, jsonify
from sqlalchemy import select
from models import db, Round, Player
from routes.auth import player_required

stats_bp = Blueprint("stats", __name__, url_prefix="/api/stats")

def compute_player_summary(player_id: int, season_year: int | None = None) -> dict:
    target_year = season_year if season_year is not None else date.today().year
    season_start = date(target_year, 1, 1)
    season_end = date(target_year, 12, 31)

    stmt = (
        select(Round)
        .where(
            Round.player_id == player_id,
            Round.date >= season_start,
            Round.date <= season_end,
        )
        .order_by(Round.date.asc(), Round.id.asc())
    )
    rounds = db.session.scalars(stmt).all()

    total_rounds = len(rounds)
    if total_rounds == 0:
        return {
            "total_rounds": 0,
            "scoring_average": None,
            "avg_score_to_par": None,
            "best_round": None,
            "fir_percentage": None,
            "avg_fir": None,
            "avg_total_fairways": None,
            "gir_percentage": None,
            "avg_gir": None,
            "putts_per_round": None,
            "putts_per_gir": None,
            "scrambling_percentage": None,
            "sand_save_percentage": None,
            "avg_penalties": None,
            "trend": [],
        }

    scores = [r.total_score for r in rounds]
    scores_to_par = [r.total_score - r.course.par for r in rounds]

    fir_rounds = [r for r in rounds if r.fairways_hit is not None and r.course.total_fairways > 0]
    fir_pct = (
        round((sum(r.fairways_hit for r in fir_rounds) / sum(r.course.total_fairways for r in fir_rounds)) * 100, 1)
        if fir_rounds else None
    )
    avg_fir = (
        round(sum(r.fairways_hit for r in fir_rounds) / len(fir_rounds), 1)
        if fir_rounds else None
    )
    avg_total_fairways = (
        round(sum(r.course.total_fairways for r in fir_rounds) / len(fir_rounds), 1)
        if fir_rounds else None
    )

    gir_rounds = [r for r in rounds if r.greens_in_regulation is not None]
    gir_pct = (
        round((sum(r.greens_in_regulation for r in gir_rounds) / (len(gir_rounds) * 18)) * 100, 1)
        if gir_rounds else None
    )
    avg_gir = (
        round(sum(r.greens_in_regulation for r in gir_rounds) / len(gir_rounds), 1)
        if gir_rounds else None
    )

    putt_rounds = [r for r in rounds if r.total_putts is not None]
    putts_per_round = (
        round(sum(r.total_putts for r in putt_rounds) / len(putt_rounds), 2)
        if putt_rounds else None
    )

    gir_and_putt_rounds = [
        r for r in rounds
        if r.greens_in_regulation is not None and r.greens_in_regulation > 0 and r.total_putts is not None
    ]
    putts_per_gir = (
        round(
            sum(r.total_putts for r in gir_and_putt_rounds)
            / sum(r.greens_in_regulation for r in gir_and_putt_rounds),
            2,
        )
        if gir_and_putt_rounds else None
    )

    ud_rounds = [
        r for r in rounds
        if r.up_and_downs_made is not None and r.up_and_downs_attempts is not None and r.up_and_downs_attempts > 0
    ]
    scrambling_pct = (
        round(
            (sum(r.up_and_downs_made for r in ud_rounds) / sum(r.up_and_downs_attempts for r in ud_rounds)) * 100,
            1,
        )
        if ud_rounds else None
    )

    ss_rounds = [
        r for r in rounds
        if r.sand_saves_made is not None and r.sand_saves_attempts is not None and r.sand_saves_attempts > 0
    ]
    sand_save_pct = (
        round(
            (sum(r.sand_saves_made for r in ss_rounds) / sum(r.sand_saves_attempts for r in ss_rounds)) * 100,
            1,
        )
        if ss_rounds else None
    )

    best = min(rounds, key=lambda r: (r.total_score - r.course.par, r.total_score))

    trend = [
        {
            "id": r.id,
            "date": r.date.isoformat(),
            "course_name": r.course.name,
            "total_score": r.total_score,
            "score_to_par": r.total_score - r.course.par,
            "gir": r.greens_in_regulation,
            "putts": r.total_putts,
        }
        for r in rounds[-15:]
    ]

    return {
        "total_rounds": total_rounds,
        "scoring_average": round(sum(scores) / total_rounds, 2),
        "avg_score_to_par": round(sum(scores_to_par) / total_rounds, 2),
        "best_round": {
            "id": best.id,
            "total_score": best.total_score,
            "score_to_par": best.total_score - best.course.par,
            "course_name": best.course.name,
            "date": best.date.isoformat(),
        },
        "fir_percentage": fir_pct,
        "avg_fir": avg_fir,
        "avg_total_fairways": avg_total_fairways,
        "gir_percentage": gir_pct,
        "avg_gir": avg_gir,
        "putts_per_round": putts_per_round,
        "putts_per_gir": putts_per_gir,
        "scrambling_percentage": scrambling_pct,
        "sand_save_percentage": sand_save_pct,
        "avg_penalties": round(sum(r.penalties for r in rounds) / total_rounds, 2),
        "trend": trend,
    }

@stats_bp.get("/summary")
@player_required
def get_stats_summary(current_player: Player):
    return jsonify(compute_player_summary(current_player.id)), 200