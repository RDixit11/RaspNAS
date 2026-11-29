from functools import wraps

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, jwt_required

from CONTROLLER.database import db_connection_guard
from CONTROLLER.USER_DB_CONTROLLER.db_user_mngr_auth import DBUserMngrAuth
from CONTROLLER.OS_CONTROLLER.os_samba_user_manager import OSSambaUserManager
from CONTROLLER.OS_CONTROLLER.os_group_manager import OSGroupManager
from CONTROLLER.SAMBA_CONTROLLER.samba_user_manager import SambaUserManager
from CONTROLLER.SAMBA_CONTROLLER.samba_share_manager import SambaShareManager

admin_bp = Blueprint("admin", __name__, url_prefix="/admin")


def admin_required(fn):
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        claims = get_jwt()
        if not DBUserMngrAuth.is_admin(int(claims["sub"])):
            return jsonify(error="Administrator access required"), 403
        return fn(*args, **kwargs)
    return wrapper


def revoke_other_sessions():
    claims = get_jwt()
    admin_jti = claims["jti"]
    with db_connection_guard() as conn:
        rows = conn.execute(
            "SELECT jti, user_id, expires_at FROM issued_tokens WHERE jti != ?",
            (admin_jti,),
        ).fetchall()
        for row in rows:
            conn.execute(
                "INSERT OR IGNORE INTO revoked_tokens (jti, user_id, expires_at) VALUES (?, ?, ?)",
                (row["jti"], row["user_id"], row["expires_at"]),
            )
        conn.execute("DELETE FROM issued_tokens WHERE jti != ?", (admin_jti,))


def require_json():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None


@admin_bp.post("/useradd")
@admin_required
def useradd():
    data = require_json()
    if not data:
        return jsonify(error="Invalid JSON body"), 400
    username, password = data.get("username"), data.get("password")
    if not username or not password:
        return jsonify(error="username and password are required"), 400

    try:
        OSSambaUserManager.create_os_samba_system_user(username)
        SambaUserManager.create_samba_user(username, password)
        user_id = DBUserMngrAuth.create_user(username, password, data.get("email"), bool(data.get("isAdmin", False)))
        if not user_id:
            return jsonify(error="Username already exists"), 409
    except Exception as exc:
        return jsonify(error=str(exc)), 400

    revoke_other_sessions()
    return jsonify(id=user_id, username=username), 201


@admin_bp.post("/userdel")
@admin_required
def userdel():
    data = require_json()
    if not data:
        return jsonify(error="Invalid JSON body"), 400
    user_id = data.get("id")
    user = DBUserMngrAuth.get_user_by_id(user_id)
    if user is None:
        return jsonify(error="User not found"), 404
    try:
        SambaUserManager.delete_samba_user(user["username"])
        OSSambaUserManager.delete_os_samba_system_user(user["username"])
        DBUserMngrAuth.delete_user(user_id)
        with db_connection_guard() as conn:
            conn.execute("DELETE FROM issued_tokens WHERE user_id = ?", (int(user_id),))
    except Exception as exc:
        return jsonify(error=str(exc)), 400

    revoke_other_sessions()
    return jsonify(message="User deleted", id=int(user_id)), 200


@admin_bp.get("/getusers")
@admin_required
def getusers():
    users = [dict(row) for row in DBUserMngrAuth.get_users()]
    return jsonify(users=users), 200


@admin_bp.post("/usermod")
@admin_required
def usermod():
    data = require_json()
    if not data or data.get("id") is None:
        return jsonify(error="Invalid JSON body"), 400
    user_id = int(data["id"])
    old = DBUserMngrAuth.get_user_by_id(user_id)
    if old is None:
        return jsonify(error="User not found"), 404

    new_username = data.get("username")
    new_password = data.get("password")
    is_admin = data.get("isAdmin")
    email = data.get("email")
    try:
        if new_username is not None or new_password is not None:
            SambaUserManager.modify_samba_user(old["username"], new_username, new_password)
            if new_username is not None and new_username != old["username"]:
                OSSambaUserManager.rename_os_samba_system_user(old["username"], new_username)
        if not DBUserMngrAuth.update_user(user_id, new_password, new_username, email, is_admin):
            if not (new_username is None and new_password is None and email is None and is_admin is None):
                return jsonify(error="Failed to update user"), 409
    except Exception as exc:
        return jsonify(error=str(exc)), 400

    revoke_other_sessions()
    return jsonify(message="User modified", id=user_id), 200


@admin_bp.post("/grpadd")
@admin_required
def grpadd():
    data = require_json()
    name = data.get("name") if data else None
    if not name:
        return jsonify(error="name is required"), 400
    try:
        OSGroupManager.create_group(name)
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    revoke_other_sessions()
    return jsonify(name="smb_group_" + name), 201


@admin_bp.get("/getgroups")
@admin_required
def getgroups():
    import grp
    groups = []
    for item in grp.getgrall():
        if item.gr_name.startswith("smb_group_"):
            groups.append({"name": item.gr_name, "users": sorted(item.gr_mem)})
    return jsonify(groups=groups), 200


@admin_bp.post("/grpdel")
@admin_required
def grpdel():
    data = require_json()
    name = data.get("name") if data else None
    if not name:
        return jsonify(error="name is required"), 400
    if not name.startswith("smb_group_"):
        name = "smb_group_" + name
    try:
        OSGroupManager.delete_group(name)
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    revoke_other_sessions()
    return jsonify(message="Group deleted", name=name), 200


@admin_bp.post("/grpmod")
@admin_required
def grpmod():
    data = require_json()
    if not data or not data.get("name"):
        return jsonify(error="name is required"), 400
    name = data["name"]
    if not name.startswith("smb_group_"):
        name = "smb_group_" + name
    add_users = data.get("addUsers", [])
    remove_users = data.get("removeUsers", [])
    try:
        for username in add_users:
            OSGroupManager.add_user_to_group(username, name)
        for username in remove_users:
            OSGroupManager.remove_user_from_group(username, name)
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    revoke_other_sessions()
    return jsonify(message="Group modified", name=name), 200


@admin_bp.post("/kickuser")
@admin_required
def kickuser():
    data = require_json()
    user_id = data.get("id") if data else None
    if user_id is None:
        return jsonify(error="id is required"), 400
    with db_connection_guard() as conn:
        rows = conn.execute("SELECT jti, expires_at FROM issued_tokens WHERE user_id = ?", (int(user_id),)).fetchall()
        for row in rows:
            conn.execute(
                "INSERT OR IGNORE INTO revoked_tokens (jti, user_id, expires_at) VALUES (?, ?, ?)",
                (row["jti"], int(user_id), row["expires_at"]),
            )
        conn.execute("DELETE FROM issued_tokens WHERE user_id = ?", (int(user_id),))
    return jsonify(message="User sessions revoked", id=int(user_id)), 200


@admin_bp.get("/getsmbconf")
@admin_required
def getsmbconf():
    from CONTROLLER.SAMBA_CONTROLLER.samba_config_manager import SambaConfigManager
    manager = SambaConfigManager()
    try:
        manager.parse_smb_conf_to_dict()
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    return jsonify(manager.smb_conf), 200


@admin_bp.post("/modsmbconf")
@admin_required
def modsmbconf():
    data = require_json()
    if not data:
        return jsonify(error="Invalid JSON body"), 400
    from CONTROLLER.SAMBA_CONTROLLER.samba_config_manager import SambaConfigManager
    manager = SambaConfigManager()
    try:
        manager.parse_smb_conf_to_dict()
        manager.smb_conf.update(data)
        manager.save_smb_conf_to_file()
        manager.reload_samba_config()
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    revoke_other_sessions()
    return jsonify(message="Samba configuration modified"), 200


@admin_bp.post("/shareadd")
@admin_required
def shareadd():
    data = require_json()
    if not data or not data.get("name"):
        return jsonify(error="Share name is required"), 400
    try:
        manager = SambaShareManager()
        manager.create_share(data["name"], data.get("directory", data["name"]))
        if data.get("config"):
            manager.configure_share(data["name"], data["config"])
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    revoke_other_sessions()
    return jsonify(message="Share created", name=data["name"]), 201


@admin_bp.post("/sharemod")
@admin_required
def sharemod():
    data = require_json()
    if not data or not data.get("name") or not isinstance(data.get("config"), dict):
        return jsonify(error="name and config are required"), 400
    try:
        SambaShareManager().configure_share(data["name"], data["config"])
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    revoke_other_sessions()
    return jsonify(message="Share modified", name=data["name"]), 200


@admin_bp.post("/sharedel")
@admin_required
def sharedel():
    data = require_json()
    if not data or not data.get("name"):
        return jsonify(error="name is required"), 400
    name = data["name"]
    try:
        manager = SambaShareManager()
        config = manager.get_share_config(name)
        manager.delete_share(name)
        import shutil
        from pathlib import Path
        path = config.get("path")
        if path:
            shutil.rmtree(path, ignore_errors=True)
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    revoke_other_sessions()
    return jsonify(message="Share deleted", name=name), 200


@admin_bp.get("/getallshares")
@admin_required
def getallshares():
    try:
        shares = SambaShareManager().get_all_shares()
        result = {}
        for section, config in shares.items():
            share_name = section.strip("[]")
            result[share_name] = {
                "config": config,
                "validUsers": config.get("valid users", ""),
                "invalidUsers": config.get("invalid users", ""),
                "readUsers": config.get("read list", ""),
                "writeUsers": config.get("write list", ""),
                "adminUsers": config.get("admin users", ""),
            }
    except Exception as exc:
        return jsonify(error=str(exc)), 400
    return jsonify(shares=result), 200

