from datetime import date, datetime, timedelta, timezone
from werkzeug.security import generate_password_hash
from app import app
from models import db, Player, Coach, CoachInvite, CoachPlayer, Course, Round


def seed_database():
    with app.app_context():
        if Course.query.first():
            print("Database already seeded.")
            return

        modena_pars = [4, 4, 3, 5, 4, 3, 5, 4, 4, 5, 3, 4, 5, 4, 3, 4, 3, 5]  # 72
        bologna_pars = [4, 3, 5, 3, 4, 5, 4, 4, 4, 3, 5, 4, 5, 4, 4, 4, 3, 4]  # 72
        roveri_pars = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 3, 4, 4, 5]   # 72
        simone_pars = [4, 4, 4, 3, 4, 4, 3, 5, 5, 4, 4, 5, 3, 4, 4, 4, 3, 5]   # 72

        courses = [
            Course(
                name="Modena Golf & Country Club",
                par=72,
                hole_pars=modena_pars,
                total_fairways=13,
                course_rating=72.6,
                slope_rating=133,
            ),
            Course(
                name="Golf Club Bologna",
                par=72,
                hole_pars=bologna_pars,
                total_fairways=14,
                course_rating=71.8,
                slope_rating=130,
            ),
            Course(
                name="Royal Park I Roveri",
                par=72,
                hole_pars=roveri_pars,
                total_fairways=14,
                course_rating=73.4,
                slope_rating=137,
            ),
            Course(
                name="Marco Simone Golf & Country Club",
                par=72,
                hole_pars=simone_pars,
                total_fairways=14,
                course_rating=74.1,
                slope_rating=140,
            ),
        ]
        db.session.add_all(courses)
        db.session.flush()

        # 4 Players
        tiger = Player(
            username="tiger_demo",
            email="player@golftracker.com",
            password_hash=generate_password_hash("password123"),
            home_club="Modena Golf & Country Club",
        )
        rory = Player(
            username="rory_club",
            email="rory@golftracker.com",
            password_hash=generate_password_hash("password123"),
            home_club="Royal Park I Roveri",
        )
        francesco = Player(
            username="francesco_m",
            email="francesco@golftracker.com",
            password_hash=generate_password_hash("password123"),
            home_club="Golf Club Bologna",
        )
        nelly = Player(
            username="nelly_k",
            email="nelly@golftracker.com",
            password_hash=generate_password_hash("password123"),
            home_club="Marco Simone Golf & Country Club",
        )

        # Coach
        coach_butch = Coach(
            username="coach_butch",
            email="coach@golftracker.com",
            password_hash=generate_password_hash("password123"),
            home_club="Modena Golf & Country Club",
            certification="PGA Class A Professional",
        )

        db.session.add_all([tiger, rory, francesco, nelly, coach_butch])
        db.session.flush()

        # Coaching relationships:
        # - tiger & rory active (ready for multi-athlete comparison demo)
        # - francesco pending (ready for handshake Accept/Decline demo)
        # - nelly unlinked (ready for search & request demo)
        links = [
            CoachPlayer(coach_id=coach_butch.id, player_id=tiger.id, status="active"),
            CoachPlayer(coach_id=coach_butch.id, player_id=rory.id, status="active"),
            CoachPlayer(coach_id=coach_butch.id, player_id=francesco.id, status="pending"),
        ]
        db.session.add_all(links)

        # Single-use invite token for testing new coach registration
        demo_invite = CoachInvite(
            token="DEMO-COACH-INVITE-2026",
            expires_at=datetime.now(timezone.utc) + timedelta(days=30),
        )
        db.session.add(demo_invite)

        def make_round(player, course, dt, tees, scores, fir, gir, putts, ud_m, ud_a, ss_m, ss_a, pen, notes):
            return Round(
                player_id=player.id,
                course_id=course.id,
                date=dt,
                tees=tees,
                hole_scores=scores,
                total_score=sum(scores),
                fairways_hit=fir,
                greens_in_regulation=gir,
                total_putts=putts,
                up_and_downs_made=ud_m,
                up_and_downs_attempts=ud_a,
                sand_saves_made=ss_m,
                sand_saves_attempts=ss_a,
                penalties=pen,
                notes=notes,
            )

        c_mod, c_bol, c_rov, c_sim = courses

        sample_rounds = [
            # Previous-season round (2025) to verify current-season filtering
            make_round(
                tiger, c_mod, date(2025, 11, 14), "Championship",
                [5, 4, 4, 5, 5, 3, 5, 4, 5, 5, 3, 5, 5, 4, 3, 5, 4, 5],  # 79 (+7)
                8, 10, 34, 3, 8, 0, 2, 2, "End of 2025 season round (excluded from 2026 stats).",
            ),

            # --- TIGER DEMO: 8 rounds in 2026 ---
            make_round(
                tiger, c_mod, date(2026, 3, 18), "Championship",
                [4, 5, 3, 5, 4, 4, 5, 4, 5, 5, 3, 4, 5, 4, 4, 4, 3, 5],  # 76 (+4)
                9, 11, 33, 3, 7, 1, 2, 1, "Season opener; rusty wedge distances.",
            ),
            make_round(
                tiger, c_bol, date(2026, 4, 9), "White",
                [4, 4, 5, 3, 4, 5, 4, 4, 4, 3, 5, 4, 5, 4, 4, 5, 3, 4],  # 74 (+2)
                10, 12, 31, 4, 6, 1, 2, 1, "Solid tee shots, two three-putts.",
            ),
            make_round(
                tiger, c_mod, date(2026, 5, 12), "Championship",
                [4, 4, 3, 5, 4, 3, 5, 4, 4, 5, 3, 4, 5, 4, 3, 5, 3, 5],  # 73 (+1)
                10, 13, 30, 3, 5, 1, 1, 0, "Very steady iron play all day.",
            ),
            make_round(
                tiger, c_rov, date(2026, 6, 21), "Championship",
                [4, 4, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 3, 4, 4, 4],  # 70 (-2)
                12, 15, 29, 2, 3, 1, 1, 0, "Best ball-striking round of the summer.",
            ),
            make_round(
                tiger, c_sim, date(2026, 7, 29), "Championship",
                [5, 4, 4, 3, 4, 5, 3, 5, 5, 4, 4, 5, 4, 4, 4, 4, 3, 5],  # 75 (+3)
                8, 11, 32, 4, 7, 0, 2, 2, "Heavy rough penalised missed fairways.",
            ),
            make_round(
                tiger, c_mod, date(2026, 9, 6), "Championship",
                [4, 4, 3, 5, 4, 3, 4, 4, 4, 5, 3, 4, 5, 4, 3, 4, 3, 5],  # 71 (-1)
                11, 14, 29, 3, 4, 1, 2, 0, "Great pace on fast greens.",
            ),
            make_round(
                tiger, c_bol, date(2026, 10, 12), "White",
                [4, 3, 5, 3, 4, 5, 4, 4, 4, 3, 5, 4, 5, 4, 4, 4, 3, 4],  # 72 (E)
                11, 13, 30, 3, 5, 1, 1, 0, "Even par round with zero penalties.",
            ),
            make_round(
                tiger, c_mod, date(2026, 11, 19), "Championship",
                [4, 4, 3, 4, 4, 3, 5, 4, 4, 4, 3, 4, 5, 4, 3, 4, 3, 4],  # 69 (-3)
                12, 16, 28, 2, 2, 1, 1, 0, "Bogey-free back nine, season low 69.",
            ),

            # --- RORY CLUB: 7 rounds in 2026 ---
            make_round(
                rory, c_rov, date(2026, 3, 25), "Championship",
                [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 3, 4, 4, 5],  # 72 (E)
                10, 14, 32, 2, 4, 0, 1, 1, "Good distance off the tee, cold putter.",
            ),
            make_round(
                rory, c_sim, date(2026, 4, 22), "Championship",
                [4, 4, 4, 3, 4, 4, 3, 5, 5, 4, 4, 5, 3, 4, 4, 4, 3, 4],  # 71 (-1)
                11, 15, 31, 2, 3, 1, 1, 0, "Controlled trajectory in crosswinds.",
            ),
            make_round(
                rory, c_rov, date(2026, 6, 4), "Championship",
                [4, 5, 3, 5, 4, 4, 4, 5, 4, 4, 4, 3, 5, 5, 3, 4, 4, 5],  # 75 (+3)
                8, 12, 33, 2, 6, 1, 2, 2, "Two penalty drops off the tee.",
            ),
            make_round(
                rory, c_mod, date(2026, 7, 14), "Championship",
                [4, 4, 3, 4, 4, 3, 5, 4, 4, 5, 3, 4, 4, 4, 3, 4, 3, 5],  # 70 (-2)
                11, 15, 29, 2, 3, 1, 1, 0, "Attacked par-5s effectively.",
            ),
            make_round(
                rory, c_rov, date(2026, 8, 28), "Championship",
                [4, 4, 3, 5, 4, 4, 3, 4, 4, 4, 4, 3, 5, 4, 3, 4, 4, 5],  # 71 (-1)
                12, 14, 30, 3, 4, 0, 1, 0, "Consistent fairways and greens.",
            ),
            make_round(
                rory, c_bol, date(2026, 10, 18), "Championship",
                [4, 3, 5, 3, 4, 5, 4, 4, 5, 3, 5, 4, 5, 4, 4, 4, 3, 4],  # 73 (+1)
                9, 13, 31, 3, 5, 1, 2, 1, "Missed a couple of short par saves.",
            ),
            make_round(
                rory, c_rov, date(2026, 11, 24), "Championship",
                [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 4, 4, 3, 4, 4, 4],  # 70 (-2)
                12, 16, 29, 1, 2, 1, 1, 0, "Strong finish with back-to-back birdies.",
            ),

            # --- FRANCESCO M: 6 rounds in 2026 ---
            make_round(
                francesco, c_bol, date(2026, 4, 2), "White",
                [4, 4, 5, 3, 4, 5, 4, 5, 4, 3, 5, 4, 5, 4, 4, 5, 3, 5],  # 75 (+3)
                11, 11, 31, 4, 7, 1, 2, 0, "Accurate off the tee, irons slightly short.",
            ),
            make_round(
                francesco, c_mod, date(2026, 5, 19), "White",
                [4, 4, 3, 5, 4, 3, 5, 4, 4, 5, 3, 4, 5, 4, 4, 4, 3, 5],  # 73 (+1)
                11, 12, 30, 4, 6, 1, 1, 0, "Great scrambling around the greens.",
            ),
            make_round(
                francesco, c_bol, date(2026, 7, 3), "White",
                [4, 3, 5, 3, 4, 5, 4, 4, 4, 3, 5, 4, 5, 4, 4, 4, 3, 4],  # 72 (E)
                12, 13, 29, 4, 5, 1, 1, 0, "Tidy even-par round at home club.",
            ),
            make_round(
                francesco, c_rov, date(2026, 8, 16), "White",
                [4, 4, 3, 5, 5, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 4, 4, 5],  # 74 (+2)
                10, 12, 31, 3, 6, 1, 2, 1, "Challenging pin positions on back nine.",
            ),
            make_round(
                francesco, c_bol, date(2026, 10, 5), "White",
                [4, 3, 5, 3, 4, 5, 4, 4, 4, 3, 4, 4, 5, 4, 4, 4, 3, 4],  # 71 (-1)
                13, 14, 28, 3, 4, 1, 1, 0, "13/14 fairways hit and 28 putts.",
            ),
            make_round(
                francesco, c_mod, date(2026, 11, 11), "White",
                [4, 4, 3, 5, 4, 3, 5, 4, 4, 5, 3, 4, 5, 4, 3, 4, 3, 5],  # 72 (E)
                11, 13, 29, 4, 5, 0, 1, 0, "Consistent ball flight in cool weather.",
            ),

            # --- NELLY K: 5 rounds in 2026 ---
            make_round(
                nelly, c_sim, date(2026, 4, 28), "Blue",
                [4, 4, 4, 3, 4, 4, 3, 5, 5, 4, 4, 5, 3, 4, 4, 4, 3, 5],  # 72 (E)
                12, 14, 30, 3, 4, 1, 1, 0, "Clean opening round at Marco Simone.",
            ),
            make_round(
                nelly, c_rov, date(2026, 6, 15), "Blue",
                [4, 4, 3, 5, 4, 4, 3, 4, 4, 4, 4, 3, 5, 4, 3, 4, 4, 4],  # 70 (-2)
                13, 15, 29, 2, 3, 1, 1, 0, "Sharp wedge proximity all round.",
            ),
            make_round(
                nelly, c_sim, date(2026, 8, 9), "Blue",
                [4, 4, 4, 3, 4, 4, 3, 5, 5, 4, 4, 5, 3, 5, 4, 4, 3, 5],  # 73 (+1)
                11, 13, 31, 3, 5, 0, 1, 1, "One water hazard on 14.",
            ),
            make_round(
                nelly, c_bol, date(2026, 9, 27), "Blue",
                [4, 3, 5, 3, 4, 4, 4, 4, 4, 3, 5, 4, 5, 4, 4, 4, 3, 4],  # 71 (-1)
                12, 15, 29, 2, 3, 1, 1, 0, "15 greens in regulation.",
            ),
            make_round(
                nelly, c_sim, date(2026, 11, 8), "Blue",
                [4, 4, 4, 3, 4, 4, 3, 4, 5, 4, 4, 5, 3, 4, 4, 4, 3, 4],  # 70 (-2)
                13, 16, 28, 2, 2, 1, 1, 0, "Season-best 70 at Marco Simone.",
            ),
        ]

        db.session.add_all(sample_rounds)
        db.session.commit()
        print("Database seeded successfully!")
        print("  Player 1 (8 rounds, active):   player@golftracker.com    / password123")
        print("  Player 2 (7 rounds, active):   rory@golftracker.com      / password123")
        print("  Player 3 (6 rounds, pending):  francesco@golftracker.com / password123")
        print("  Player 4 (5 rounds, unlinked): nelly@golftracker.com     / password123")
        print("  Coach demo:                    coach@golftracker.com     / password123")
        print("  Coach invite token:            DEMO-COACH-INVITE-2026")


if __name__ == "__main__":
    seed_database()