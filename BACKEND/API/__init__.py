from flask import Flask
from flask_jwt_extended import JWTManager

from API.ROUTES.auth import auth_bp
from API.ROUTES.admin import admin_bp
from API.ROUTES.storage import storage_bp
from CONTROLLER.database import db_connection_guard, init_db


def create_app():
    app = Flask(__name__)
    app.config["JWT_SECRET_KEY"] = "TestowySekretnyKluczJWT"
    app.config["JWT_TOKEN_LOCATION"] = ["cookies"]
    app.config["JWT_COOKIE_SECURE"] = False
    app.config["JWT_COOKIE_CSRF_PROTECT"] = False
    app.config["JWT_COOKIE_SAMESITE"] = "Lax"

    init_db()
    jwt = JWTManager(app)

    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload):
        jti = jwt_payload["jti"]
        with db_connection_guard() as conn:
            row = conn.execute("SELECT jti FROM revoked_tokens WHERE jti = ?", (jti,)).fetchone()
        return row is not None

    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(storage_bp)
    return app
