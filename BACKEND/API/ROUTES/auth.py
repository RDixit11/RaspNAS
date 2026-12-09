from flask import Blueprint, jsonify, request, make_response
from flask_jwt_extended import (
    create_access_token, get_jwt, jwt_required, set_access_cookies,
    unset_jwt_cookies,
)

from CONTROLLER.database import db_connection_guard
from CONTROLLER.USER_DB_CONTROLLER.db_user_mngr_auth import DBUserMngrAuth


auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


def revoke_jti(jti, user_id, expires_at):
    with db_connection_guard() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO revoked_tokens (jti, user_id, expires_at) VALUES (?, ?, ?)",
            (jti, int(user_id), int(expires_at)),
        )
        conn.execute("DELETE FROM issued_tokens WHERE jti = ?", (jti,))


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Invalid JSON body"), 400

    username = data.get("username")
    password = data.get("password")
    if not isinstance(username, str) or not username.strip():
        return jsonify(error="Username is required"), 400
    if not isinstance(password, str) or not password:
        return jsonify(error="Password is required"), 400

    user = DBUserMngrAuth.get_user_by_username(username.strip())
    if user is None or not DBUserMngrAuth.verify_user_password(username.strip(), password):
        return jsonify(error="Invalid username or password"), 401

    token = create_access_token(
        identity=str(user["id"]),
        additional_claims={"username": user["username"], "isAdmin": bool(user["isAdmin"])},
    )
    payload = get_unverified_jwt_payload(token)

    with db_connection_guard() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO issued_tokens (jti, user_id, expires_at) VALUES (?, ?, ?)",
            (payload["jti"], int(user["id"]), int(payload["exp"])),
        )

    response = make_response(jsonify(message="Logged in"), 200)
    set_access_cookies(response, token)
    return response


def get_unverified_jwt_payload(token):
    from flask_jwt_extended import decode_token
    return decode_token(token)


@auth_bp.get("/logout")
@jwt_required()
def logout():
    claims = get_jwt()
    revoke_jti(claims["jti"], claims["sub"], claims["exp"])
    response = make_response(jsonify(message="Logged out"), 200)
    unset_jwt_cookies(response)
    return response

