import os
from flask import Flask, jsonify
from flask_migrate import Migrate
from flask_cors import CORS
from models import db
from routes.auth import auth_bp
from routes.courses import courses_bp
from routes.rounds import rounds_bp
from routes.stats import stats_bp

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

    @app.get("/api/health")
    def health_check():
        return jsonify({"status": "ok", "service": "golf-stats-tracker-api"}), 200

    return app

app = create_app()

if __name__ == "__main__":
    app.run(debug=True, port=5000)