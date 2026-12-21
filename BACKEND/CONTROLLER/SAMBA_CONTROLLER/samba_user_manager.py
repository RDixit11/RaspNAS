import subprocess



class SambaUserManager:

    @staticmethod
    def samba_user_exists(username) -> bool:
        process = subprocess.run(
            ["pdbedit", "-L"],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            raise RuntimeError(
                f"Failed to get samba users: "
                f"{process.stderr.strip()}"
            )

        for line in process.stdout.splitlines():
            samba_username = line.split(":", 1)[0]

            if samba_username == username:
                return True

        return False
    
    
    @staticmethod
    def get_samba_users() -> list:
        process = subprocess.run(
            ["pdbedit", "-L"],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()
            raise RuntimeError(
                f"Failed to get samba users: {error}"
            )

        users = []

        for line in process.stdout.splitlines():
            if line.strip():
                username = line.split(":", 1)[0]
                users.append(username)

        return users


    @staticmethod
    def create_samba_user(username, password):

        if SambaUserManager.samba_user_exists(username):
            raise ValueError(
                f"Samba user '{username}' already exists."
            )

        process = subprocess.run(
            ["smbpasswd", "-a", "-s", username],
            input=f"{password}\n{password}\n",
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            raise RuntimeError(
                f"Failed to create samba user: "
                f"{process.stderr.strip()}"
            )

    @staticmethod
    def delete_samba_user(username):
        if not SambaUserManager.samba_user_exists(username):
            raise ValueError(
                f"Samba user '{username}' does not exist."
            )

        process = subprocess.run(
            ["smbpasswd", "-x", username],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()
            raise RuntimeError(
                f"Failed to delete samba user"
                f"'{username}': {error}"
            )

    @staticmethod
    def modify_samba_user(username, new_username=None, new_password=None):
        if not SambaUserManager.samba_user_exists(username):
            raise ValueError(
                f"Samba user '{username}' does not exists."
            )

        if new_username is None and new_password is None:
            raise ValueError(
                "New username or pasword required."
            )

        target_username = username

        if new_username is not None and new_username != username:
            if SambaUserManager.samba_user_exists(new_username):
                raise ValueError(
                    f"Samba user '{new_username}' already exists."
                )

            import pwd

            try:
                pwd.getpwnam(new_username)
            except KeyError:
                raise ValueError(
                    f"System user '{new_username}' does not exists."
                )

            if new_password is None:
                raise ValueError(
                    "New password required."
                )

            process = subprocess.run(
                ["smbpasswd", "-x", username],
                capture_output=True,
                text=True
            )

            if process.returncode != 0:
                error = process.stderr.strip() or process.stdout.strip()
                raise RuntimeError(
                    f"Failed to delete samba user: {error}"
                )

            process = subprocess.run(
                ["smbpasswd", "-a", "-s", new_username],
                input=f"{new_password}\n{new_password}\n",
                capture_output=True,
                text=True
            )

            if process.returncode != 0:
                error = process.stderr.strip() or process.stdout.strip()
                raise RuntimeError(
                    f"Old account deleted but new account not created "
                    f"'{new_username}': {error}"
                )

            target_username = new_username

        elif new_password is not None:
            process = subprocess.run(
                ["smbpasswd", "-s", target_username],
                input=f"{new_password}\n{new_password}\n",
                capture_output=True,
                text=True
            )

            if process.returncode != 0:
                error = process.stderr.strip() or process.stdout.strip()
                raise RuntimeError(
                    f"Failed to rename user"
                    f"'{target_username}': {error}"
                )

        return target_username