import os
import secrets
from datetime import datetime, timedelta, timezone
import click
from flask import Flask, jsonify
from flask_migrate import Migrate
from flask_cors import CORS
from models import db, CoachInvite
from routes.auth import auth_bp
from routes.courses import courses_bp
from routes.rounds import rounds_bp
from routes.stats import stats_bp
from routes.access import access_bp
from routes.coach import coach_bp

migrate = Migrate()


def create_app():
    app = Flask(__name__)

    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev-secret-key-change-in-prod")
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///golf_tracker.db"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    CORS(app)
    db.init_app(app)
    migrate.init_app(app, db)

    app.register_blueprint(auth_bp)
    app.register_blueprint(courses_bp)
    app.register_blueprint(rounds_bp)
    app.register_blueprint(stats_bp)
    app.register_blueprint(access_bp)
    app.register_blueprint(coach_bp)

    @app.get("/api/health")
    def health_check():
        return jsonify({"status": "ok", "service": "golf-stats-tracker-api"}), 200

    @app.cli.command("generate-coach-invite")
    @click.option("--email", default=None, help="Optional email restriction for the invite.")
    @click.option("--days", default=7, type=int, help="Expiration in days (default: 7).")
    def generate_coach_invite(email: str | None, days: int):
        """Generate a single-use invitation token for Coach registration."""
        token = secrets.token_urlsafe(24)
        expires_at = datetime.now(timezone.utc) + timedelta(days=days) if days > 0 else None
        invite = CoachInvite(
            token=token,
            email=email.strip().lower() if email else None,
            expires_at=expires_at,
        )
        db.session.add(invite)
        db.session.commit()
        click.echo(f"Coach invite created:\n  Token:   {token}")
        if invite.email:
            click.echo(f"  Email:   {invite.email}")
        if expires_at:
            click.echo(f"  Expires: {expires_at.isoformat()}")

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True, port=5000)