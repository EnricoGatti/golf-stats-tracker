from datetime import date
from werkzeug.security import generate_password_hash
from app import app
from models import db, User, Course, Round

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

        demo_user = User(
            username="tiger_demo",
            email="player@golftracker.com",
            password_hash=generate_password_hash("password123"),
        )
        db.session.add(demo_user)
        db.session.flush()

        sample_rounds = [
            Round(
                user_id=demo_user.id,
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
                user_id=demo_user.id,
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
        ]
        db.session.add_all(sample_rounds)
        db.session.commit()
        print("Database seeded successfully!")


if __name__ == "__main__":
    seed_database()