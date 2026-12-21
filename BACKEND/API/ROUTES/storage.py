import os
from pathlib import Path

from flask import Blueprint, jsonify, request, send_file
from flask_jwt_extended import get_jwt, jwt_required

from CONTROLLER.USER_DB_CONTROLLER.db_user_mngr_auth import DBUserMngrAuth
from CONTROLLER.SAMBA_CONTROLLER.samba_share_manager import SambaShareManager

storage_bp = Blueprint("storage", __name__, url_prefix="/storage")


def current_user_id():
    return int(get_jwt()["sub"])


def safe_target(share_config, share_name, relative_path):
    root = Path(share_config["path"])
    target = (root / relative_path).resolve()
    if os.path.commonpath([str(root.resolve()), str(target)]) != str(root.resolve()):
        return None
    return target


def build_share_tree(root):
    root = root.resolve()
    if not root.is_dir():
        return []

    def read_directory(directory):
        entries = []
        try:
            children = sorted(directory.iterdir(), key=lambda item: item.name.lower())
        except (OSError, PermissionError):
            return entries

        for child in children:
            try:
                if child.is_symlink():
                    continue
                if child.is_dir():
                    entries.append({
                        "name": child.name,
                        "type": "directory",
                        "children": read_directory(child),
                    })
                elif child.is_file():
                    entries.append({
                        "name": child.name,
                        "type": "file",
                        "size": child.stat().st_size,
                    })
            except (OSError, PermissionError):
                continue
        return entries

    return read_directory(root)


@storage_bp.get("/getmydisk")
@jwt_required()
def getmydisk():
    user_id = current_user_id()
    manager = SambaShareManager()
    try:
        all_shares = manager.get_all_shares()
    except Exception as exc:
        return jsonify(success=False, error="Unable to read shares"), 400

    result = []
    for section, config in all_shares.items():
        share_name = section.strip("[]")
        if DBUserMngrAuth.is_view_authorized(user_id, share_name):
            root = Path(config["path"])
            result.append({
                "name": share_name,
                "access": "write" if DBUserMngrAuth.is_write_authorized(user_id, share_name) else "read",
                "contents": build_share_tree(root),
            })
    return jsonify(shares=result), 200


@storage_bp.post("/mkdir")
@jwt_required()
def mkdir():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(success=False, error="Invalid JSON body"), 400
    share_name = data.get("share")
    relative_path = data.get("path")
    if not share_name or not isinstance(relative_path, str):
        return jsonify(success=False, error="share and path are required"), 400

    user_id = current_user_id()
    if not DBUserMngrAuth.is_write_authorized(user_id, share_name):
        return jsonify(success=False, error="Write access denied"), 403
    try:
        config = SambaShareManager().get_share_config(share_name)
    except Exception:
        return jsonify(success=False, error="Share not found"), 404

    target = safe_target(config, share_name, relative_path)
    if target is None:
        return jsonify(success=False, error="Invalid path"), 400
    try:
        target.mkdir(parents=True, exist_ok=True)
    except (OSError, PermissionError):
        return jsonify(success=False, error="Directory could not be created"), 400
    return jsonify(success=True), 201


@storage_bp.post("/put")
@jwt_required()
def put_file():
    share_name = request.form.get("share")
    relative_path = request.form.get("path")
    uploaded = request.files.get("file")
    if not share_name or not relative_path or uploaded is None:
        return jsonify(success=False, error="share, path and file are required"), 400

    user_id = current_user_id()
    if not DBUserMngrAuth.is_write_authorized(user_id, share_name):
        return jsonify(success=False, error="Write access denied"), 403
    try:
        config = SambaShareManager().get_share_config(share_name)
    except Exception:
        return jsonify(success=False, error="Share not found"), 404

    target = safe_target(config, share_name, relative_path)
    if target is None:
        return jsonify(success=False, error="Invalid path"), 400
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        uploaded.save(target)
    except (OSError, PermissionError):
        return jsonify(success=False, error="File could not be uploaded"), 400
    return jsonify(success=True), 201


@storage_bp.post("/get")
@jwt_required()
def get_file():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(success=False, error="Invalid JSON body"), 400

    share_name = data.get("share")
    relative_path = data.get("path")
    if not share_name or not isinstance(relative_path, str):
        return jsonify(success=False, error="share and path are required"), 400

    user_id = current_user_id()
    if not DBUserMngrAuth.is_view_authorized(user_id, share_name):
        return jsonify(success=False, error="View access denied"), 403
    try:
        config = SambaShareManager().get_share_config(share_name)
    except Exception:
        return jsonify(success=False, error="Share not found"), 404

    target = safe_target(config, share_name, relative_path)
    if target is None:
        return jsonify(success=False, error="Invalid path"), 400
    if not target.is_file():
        return jsonify(success=False, error="File not found"), 404
    return send_file(target, as_attachment=True)
