import grp
import pwd
import subprocess





class OSSambaUserManager:

    @staticmethod
    def create_os_samba_system_user(username, groups=["samba_users"]):
        command = [
            "useradd",
            "-M",
            "-s", "/usr/sbin/nologin",
        ]

        if groups:
            command.extend(["-G", ",".join(groups)])

        command.append(username)

        subprocess.run(
            command,
            check=True,
            capture_output=True,
            text=True
        )

    @staticmethod
    def user_exists(username):
        try:
            pwd.getpwnam(username)
            return True
        except KeyError:
            return False
        
    @staticmethod
    def rename_os_samba_system_user(
        username: str,
        new_username: str
    ) -> None:
        if not OSSambaUserManager.user_exists(username):
            raise ValueError(
                f"User '{username}' does not exist."
            )

        if OSSambaUserManager.user_exists(new_username):
            raise ValueError(
                f"User '{new_username}' already exists."
            )

        process = subprocess.run(
            ["usermod", "-l", new_username, username],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()
            raise RuntimeError(
                f"Failed to rename user '{username}' "
                f"to '{new_username}': {error}"
            )
    
    @staticmethod
    def delete_os_samba_system_user(username: str) -> None:
        if not OSSambaUserManager.user_exists(username):
            raise ValueError(
                f"User '{username}' does not exist."
            )

        process = subprocess.run(
            ["userdel", username],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()
            raise RuntimeError(
                f"Failed to delete user '{username}': {error}"
            )

    @staticmethod
    def get_os_samba_users(
            groupname: str = "samba_users"
    ) -> list[str]:
        from CONTROLLER.OS_CONTROLLER.os_group_manager import OSGroupManager
        return OSGroupManager.get_group_users(groupname)

    @staticmethod
    def get_user_groups(username: str) -> list[str]:
        if not OSSambaUserManager.user_exists(username):
            raise ValueError(
                f"User '{username}' does not exist."
            )

        user = pwd.getpwnam(username)
        groups = []

        for group in grp.getgrall():
            if username in group.gr_mem or group.gr_gid == user.pw_gid:
                groups.append(group.gr_name)

        return sorted(set(groups))