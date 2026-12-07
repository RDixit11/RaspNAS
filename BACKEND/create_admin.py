from CONTROLLER.database import init_db
from CONTROLLER.USER_DB_CONTROLLER.db_user_mngr_auth import DBUserMngrAuth


USERNAME = "admin"
PASSWORD = "admin"


def main():
    init_db()

    user = DBUserMngrAuth.get_user_by_username(USERNAME)
    if user is None:
        user_id = DBUserMngrAuth.create_user(
            username=USERNAME,
            password=PASSWORD,
            is_admin=True,
        )
        if not user_id:
            raise RuntimeError("Nie udało się utworzyć użytkownika admin")
        print(f"Utworzono użytkownika admin (id={user_id})")
        return

    updated = DBUserMngrAuth.update_user(
        user_id=user["id"],
        new_password=PASSWORD,
        is_admin=True,
    )
    if not updated:
        raise RuntimeError("Nie udało się zaktualizować użytkownika admin")
    print(f"Zaktualizowano użytkownika admin (id={user['id']})")


if __name__ == "__main__":
    main()

