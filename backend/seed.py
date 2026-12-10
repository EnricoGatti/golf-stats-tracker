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
            Course(name="Modena Golf & Country Club", par=72, hole_pars=modena_pars, total_fairways=13, course_rating=72.6, slope_rating=133),
            Course(name="Golf Club Bologna", par=72, hole_pars=bologna_pars, total_fairways=14, course_rating=71.8, slope_rating=130),
            Course(name="Royal Park I Roveri", par=72, hole_pars=roveri_pars, total_fairways=14, course_rating=73.4, slope_rating=137),
            Course(name="Marco Simone Golf & Country Club", par=72, hole_pars=simone_pars, total_fairways=14, course_rating=74.1, slope_rating=140),
        ]
        db.session.add_all(courses)

        # Players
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

        # Coach
        coach_butch = Coach(
            username="coach_butch",
            email="coach@golftracker.com",
            password_hash=generate_password_hash("password123"),
            home_club="Modena Golf & Country Club",
            certification="PGA Class A Professional",
        )

        db.session.add_all([tiger, rory, francesco, coach_butch])
        db.session.flush()

        # Coaching relationships (1 active, 1 pending for handshake demo)
        links = [
            CoachPlayer(coach_id=coach_butch.id, player_id=tiger.id, status="active"),
            CoachPlayer(coach_id=coach_butch.id, player_id=rory.id, status="pending"),
        ]
        db.session.add_all(links)

        # Single-use invite token for testing new coach registration
        demo_invite = CoachInvite(
            token="DEMO-COACH-INVITE-2026",
            expires_at=datetime.now(timezone.utc) + timedelta(days=30),
        )
        db.session.add(demo_invite)

        sample_rounds = [
            # Tiger rounds
            Round(
                player_id=tiger.id,
                course_id=courses[0].id,
                date=date(2026, 10, 12),
                tees="Championship",
                hole_scores=[4, 5, 3, 5, 4, 4, 3, 5, 5, 4, 4, 3, 4, 4, 5, 3, 4, 5],  # 74 (+2)
                total_score=74,
                fairways_hit=10,
                greens_in_regulation=12,
                total_putts=31,
                up_and_downs_made=4,
                up_and_downs_attempts=6,
                sand_saves_made=1,
                sand_saves_attempts=2,
                penalties=1,
                notes="Solid iron play, missed two short birdie putts on the back nine.",
            ),
            Round(
                player_id=tiger.id,
                course_id=courses[1].id,
                date=date(2026, 11, 3),
                tees="White",
                hole_scores=[4, 4, 3, 4, 5, 3, 4, 5, 4, 4, 3, 4, 5, 4, 3, 4, 4, 4],  # 71 (-1)
                total_score=71,
                fairways_hit=11,
                greens_in_regulation=14,
                total_putts=29,
                up_and_downs_made=3,
                up_and_downs_attempts=4,
                sand_saves_made=2,
                sand_saves_attempts=2,
                penalties=0,
                notes="Bogey-free back nine.",
            ),
            # Rory rounds (for multi-athlete comparison demo)
            Round(
                player_id=rory.id,
                course_id=courses[2].id,
                date=date(2026, 10, 15),
                tees="Championship",
                hole_scores=[4, 4, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 3, 4, 4, 4],  # 70 (-2)
                total_score=70,
                fairways_hit=12,
                greens_in_regulation=15,
                total_putts=30,
                up_and_downs_made=2,
                up_and_downs_attempts=3,
                sand_saves_made=1,
                sand_saves_attempts=1,
                penalties=0,
                notes="Great driving distance and approach control.",
            ),
            Round(
                player_id=rory.id,
                course_id=courses[3].id,
                date=date(2026, 11, 5),
                tees="Championship",
                hole_scores=[5, 4, 4, 3, 4, 5, 3, 5, 5, 4, 4, 5, 4, 4, 4, 4, 3, 5],  # 75 (+3)
                total_score=75,
                fairways_hit=9,
                greens_in_regulation=11,
                total_putts=32,
                up_and_downs_made=3,
                up_and_downs_attempts=7,
                sand_saves_made=0,
                sand_saves_attempts=2,
                penalties=2,
                notes="Tough wind at Marco Simone.",
            ),
            # Francesco round
            Round(
                player_id=francesco.id,
                course_id=courses[1].id,
                date=date(2026, 10, 20),
                tees="White",
                hole_scores=[4, 4, 5, 3, 4, 5, 4, 4, 4, 3, 5, 4, 5, 4, 4, 4, 3, 5],  # 73 (+1)
                total_score=73,
                fairways_hit=11,
                greens_in_regulation=13,
                total_putts=30,
                up_and_downs_made=3,
                up_and_downs_attempts=5,
                sand_saves_made=1,
                sand_saves_attempts=2,
                penalties=0,
                notes="Consistent tee-to-green.",
            ),
        ]
        db.session.add_all(sample_rounds)
        db.session.commit()
        print("Database seeded successfully!")
        print("  Player demo: player@golftracker.com / password123")
        print("  Coach demo:  coach@golftracker.com  / password123")
        print("  Coach invite token: DEMO-COACH-INVITE-2026")


if __name__ == "__main__":
    seed_database()