import os
import subprocess
import pwd
import grp
from pathlib import Path


class OSController:

    def __init__(
        self,
        default_owner="root",
        default_group="root",
        default_permissions=0o666,
        default_path = "/RaspNAS/"
    ):
        self.default_owner = default_owner
        self.default_group = default_group
        self.default_permissions = default_permissions
        self.default_path = default_path

    def create_directory(
        self,
        path,
        owner=None,
        group=None,
        permissions=None
    ):
        owner = owner if owner is not None else self.default_owner
        group = group if group is not None else self.default_group
        permissions = (
            permissions
            if permissions is not None
            else self.default_permissions
        )

        path = Path(self.default_path + path)
        path.mkdir(parents=True, exist_ok=True)

        uid = pwd.getpwnam(owner).pw_uid
        gid = grp.getgrnam(group).gr_gid

        os.chown(path, uid, gid)
        path.chmod(permissions)

    def directory_exists(self, path: str) -> bool:
        directory_path = Path(self.default_path) / path
        return directory_path.is_dir()


os_controller = OSController()