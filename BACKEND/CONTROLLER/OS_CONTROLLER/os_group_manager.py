import grp
import subprocess
import pwd

from CONTROLLER.OS_CONTROLLER.os_samba_user_manager import OSSambaUserManager

class OSGroupManager:
    
    @staticmethod
    def group_exists(groupname: str) -> bool:
        try:
            grp.getgrnam(groupname)
            return True
        except KeyError:
            return False

    @staticmethod
    def add_user_to_group(username, groupname):
        if not OSGroupManager.group_exists(groupname):
            raise ValueError(
                f"Group '{groupname}' does not exist."
            )

        if not OSSambaUserManager.user_exists(username):
            raise ValueError(
                f"User '{groupname}' does not exist."
            )
        process = subprocess.run(
            ["usermod", "-aG", groupname, username],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()

            raise RuntimeError(
                f"Failed to add user '{username}' "
                f"to group'{groupname}': {error}"
            )

    @staticmethod
    def create_group(groupname):
        groupname = "smb_group_" + groupname
        if OSGroupManager.group_exists(groupname):
            raise ValueError(
                f"Group '{groupname}' already exists."
            )

        process = subprocess.run(
            ["groupadd", groupname],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()

            raise RuntimeError(
                f"Failed to create group '{groupname}': {error}"
            )

    @staticmethod
    def get_group_users(groupname):
        if not OSGroupManager.group_exists(groupname):
            raise ValueError(
                f"Group '{groupname}' does not exist."
            )

        group = grp.getgrnam(groupname)
        users = set(group.gr_mem)

        for user in pwd.getpwall():
            if user.pw_gid == group.gr_gid:
                users.add(user.pw_name)

        return sorted(users)

    @staticmethod
    def delete_group(groupname: str) -> None:
        if not OSGroupManager.group_exists(groupname):
            raise ValueError(
                f"Group '{groupname}' does not exist."
            )

        process = subprocess.run(
            ["groupdel", groupname],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()
            raise RuntimeError(
                f"Failed to delete group '{groupname}': {error}"
            )

    @staticmethod
    def rename_group(old_groupname: str, new_groupname: str) -> None:
        if not OSGroupManager.group_exists(old_groupname):
            raise ValueError(
                f"Group '{old_groupname}' does not exist."
            )

        if OSGroupManager.group_exists(new_groupname):
            raise ValueError(
                f"Group '{new_groupname}' already exists."
            )

        process = subprocess.run(
            ["groupmod", "-n", new_groupname, old_groupname],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()
            raise RuntimeError(
                f"Failed to rename group '{old_groupname}' "
                f"to '{new_groupname}': {error}"
            )

    @staticmethod
    def remove_user_from_group(username: str, groupname: str) -> None:
        if not OSGroupManager.group_exists(groupname):
            raise ValueError(
                f"Group '{groupname}' does not exist."
            )

        if not OSSambaUserManager.user_exists(username):
            raise ValueError(
                f"User '{username}' does not exist."
            )

        group_users = OSGroupManager.get_group_users(groupname)

        if username not in group_users:
            raise ValueError(
                f"User '{username}' is not a member of group '{groupname}'."
            )

        process = subprocess.run(
            ["gpasswd", "-d", username, groupname],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()
            raise RuntimeError(
                f"Failed to remove user '{username}' "
                f"from group '{groupname}': {error}"
            )