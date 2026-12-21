import sqlite3

from werkzeug.security import check_password_hash, generate_password_hash

from CONTROLLER.database import db_connection_guard
from CONTROLLER.OS_CONTROLLER.os_samba_user_manager import OSSambaUserManager
from CONTROLLER.SAMBA_CONTROLLER.samba_share_manager import SambaShareManager


class DBUserMngrAuth:
    @staticmethod
    def create_user(username, password, email=None, is_admin=False):
        password_hash = generate_password_hash(password)
        try:
            with db_connection_guard() as conn:
                cursor = conn.execute(
                    "INSERT INTO users (username, password, email, isAdmin) VALUES (?, ?, ?, ?)",
                    (username, password_hash, email, 1 if is_admin else 0),
                )
                return cursor.lastrowid
        except sqlite3.IntegrityError:
            return False

    @staticmethod
    def delete_user(user_id):
        with db_connection_guard() as conn:
            cursor = conn.execute("DELETE FROM users WHERE id = ?", (int(user_id),))
            return cursor.rowcount > 0

    @staticmethod
    def get_user_by_id(user_id):
        with db_connection_guard() as conn:
            return conn.execute("SELECT * FROM users WHERE id = ?", (int(user_id),)).fetchone()

    @staticmethod
    def get_user_by_username(username):
        with db_connection_guard() as conn:
            return conn.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()

    @staticmethod
    def get_users():
        with db_connection_guard() as conn:
            return conn.execute("SELECT id, username, email, isAdmin FROM users ORDER BY id").fetchall()

    @staticmethod
    def verify_user_password(username, password):
        with db_connection_guard() as conn:
            user = conn.execute("SELECT password FROM users WHERE username = ?", (username,)).fetchone()
        return bool(user and check_password_hash(user["password"], password))

    @staticmethod
    def update_user(user_id, new_password=None, new_username=None, email=None, is_admin=None):
        with db_connection_guard() as conn:
            user = conn.execute("SELECT id FROM users WHERE id = ?", (int(user_id),)).fetchone()
            if user is None:
                return False

            updates, values = [], []
            if new_password is not None:
                updates.append("password = ?")
                values.append(generate_password_hash(new_password))
            if new_username is not None:
                updates.append("username = ?")
                values.append(new_username)
            if email is not None:
                updates.append("email = ?")
                values.append(email)
            if is_admin is not None:
                updates.append("isAdmin = ?")
                values.append(1 if is_admin else 0)

            if not updates:
                return False
            values.append(int(user_id))
            try:
                cursor = conn.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", values)
                return cursor.rowcount > 0
            except sqlite3.IntegrityError:
                return False

    @staticmethod
    def revoke_all_except(user_id_excluded=None):
        with db_connection_guard() as conn:
            conn.execute("DELETE FROM revoked_tokens WHERE expires_at < strftime('%s', 'now')")
            for row in conn.execute("SELECT jti, user_id, expires_at FROM revoked_tokens"):
                pass

    @staticmethod
    def is_admin(user_id):
        user = DBUserMngrAuth.get_user_by_id(user_id)
        return bool(user and user["isAdmin"])

    @staticmethod
    def is_write_authorized(user_id, share_name):
        user = DBUserMngrAuth.get_user_by_id(user_id)
        if user is None:
            return False
        return DBUserMngrAuth._is_authorized(user["username"], share_name, write=True)

    @staticmethod
    def is_view_authorized(user_id, share_name):
        user = DBUserMngrAuth.get_user_by_id(user_id)
        if user is None:
            return False
        return DBUserMngrAuth._is_authorized(user["username"], share_name, write=False)

    @staticmethod
    def _is_authorized(username, share_name, write):
        try:
            groups = OSSambaUserManager.get_user_groups(username)
            config = SambaShareManager().get_share_config(share_name)
        except (ValueError, RuntimeError):
            return False

        def matches(option):
            tokens = config.get(option, "").replace(",", " ").split()
            for raw in tokens:
                token = raw.strip("\"'").replace("%U", username).replace("%S", share_name)
                if token == username:
                    return True
                if token.startswith("@+") and token[2:] in groups:
                    return True
                if token.startswith(("@", "+", "&")) and token[1:] in groups:
                    return True
            return False

        if matches("invalid users"):
            return False
        valid_users = config.get("valid users", "").strip()
        if valid_users and not matches("valid users"):
            return False
        if matches("admin users"):
            return True
        if matches("read list"):
            return True
        if matches("write list"):
            return True

        if write:
            writable = config.get("writable", config.get("writeable"))
            if writable is not None:
                return writable.strip().lower() in ("yes", "true", "1")
            return config.get("read only", "yes").strip().lower() not in ("yes", "true", "1")
        return True

    IsWriteAuthorized = is_write_authorized
    IsViewAuthorized = is_view_authorized
