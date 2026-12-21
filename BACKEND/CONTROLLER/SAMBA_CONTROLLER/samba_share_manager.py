import os

from CONTROLLER.SAMBA_CONTROLLER.samba_config_manager import SambaConfigManager
from CONTROLLER.SAMBA_CONTROLLER.samba_user_manager import SambaUserManager

from CONTROLLER.OS_CONTROLLER.os_controller import os_controller
from CONTROLLER.OS_CONTROLLER.os_group_manager import OSGroupManager
from CONTROLLER.OS_CONTROLLER.os_samba_user_manager import OSSambaUserManager


class SambaShareManager:

    def __init__(self, default_share_path = "/RaspNAS/") -> None:
        default_share_conf = {
            "browseable" : "no",
            "guest ok": "no",
            "read only" : "yes"
        }
        self.samba_config_manager = SambaConfigManager()
        self.samba_config_manager.parse_smb_conf_to_dict()
        self.default_share_path = default_share_path
        self.default_share_conf = default_share_conf
    
    def get_all_shares(self) -> dict[str, dict[str, str]]:
        self.samba_config_manager.parse_smb_conf_to_dict()
        config = self.samba_config_manager.smb_conf

        if config is None:
            raise ValueError(
                "Samba configuration has not been loaded."
            )

        shares = {}

        for section, settings in config.items():
            if section.lower() == "[global]":
                continue

            shares[section] = settings.copy()

        return shares

    def get_share_config(self, share_name: str) -> dict[str, str]:
        self.samba_config_manager.parse_smb_conf_to_dict()

        config = self.samba_config_manager.smb_conf

        if config is None:
            raise ValueError("Samba configuration has not been loaded.")

        section_name = f"[{share_name}]"

        if section_name not in config:
            raise ValueError(f"Share '{share_name}' does not exist.")

        return config[section_name].copy()

    def create_share(self, share_name: str, directory_name: str) -> None:
        self.samba_config_manager.parse_smb_conf_to_dict()
        section_name = f"[{share_name}]"

        if self.samba_config_manager.smb_conf is None:
            raise ValueError(
                "Samba configuration has not been loaded."
            )

        if section_name in self.samba_config_manager.smb_conf:
            raise ValueError(
                f"Share '{share_name}' already exists."
            )

        if not os_controller.directory_exists(directory_name):
            os_controller.create_directory(
                directory_name,
                owner="root",
                group="samba_users",
                permissions=0o2770,
            )

        if not os_controller.directory_exists(directory_name):
            raise ValueError(
                f"Directory '{directory_name}' does not exist."
            )

        share_path = os.path.join(
            self.default_share_path,
            directory_name
        )

        share_config = self.default_share_conf.copy()
        share_config["path"] = share_path
        self.samba_config_manager.smb_conf[section_name] = share_config
        self.samba_config_manager.save_smb_conf_to_file()
        self.samba_config_manager.reload_samba_config()
        self.samba_config_manager.parse_smb_conf_to_dict()

    def delete_share(self, share_name: str) -> None:
        section_name = f"[{share_name}]"

        if self.samba_config_manager.smb_conf is None:
            raise ValueError("Samba configuration has not been loaded.")

        if section_name not in self.samba_config_manager.smb_conf:
            raise ValueError(f"Share '{share_name}' does not exist.")

        del self.samba_config_manager.smb_conf[section_name]

        self.samba_config_manager.save_smb_conf_to_file()
        self.samba_config_manager.reload_samba_config()
        self.samba_config_manager.parse_smb_conf_to_dict()

    def configure_share(
            self,
            share_name: str,
            new_config: dict[str, str]
    ) -> None:
        section_name = f"[{share_name}]"

        config = self.samba_config_manager.smb_conf

        if config is None:
            raise ValueError("Samba configuration has not been loaded.")

        if section_name not in config:
            raise ValueError(f"Share '{share_name}' does not exist.")

        current_config = config[section_name]
        updated_config = current_config.copy()
        updated_config.update(new_config)

        share_path = updated_config.get("path")

        if not share_path:
            raise ValueError(
                f"Share '{share_name}' does not have a configured path."
            )

        osc_default_path = os_controller.default_path
        os_controller.default_path = self.default_share_path

        if not os_controller.directory_exists(share_path):
            raise ValueError(
                f"Directory '{share_path}' does not exist."
            )
        os_controller.default_path = osc_default_path


        user_keys = {
            "valid users",
            "invalid users",
            "read list",
            "write list",
            "admin users",
        }

        group_keys = {"force group"}

        users: set[str] = set()
        groups: set[str] = set()

        for key, value in updated_config.items():
            normalized_key = key.strip().lower()

            if normalized_key not in user_keys | group_keys | {"force user"}:
                continue

            tokens = value.replace(",", " ").split()

            for token in tokens:
                token = token.strip("\"'")

                if not token:
                    continue

                if "%" in token:
                    continue

                if normalized_key == "force user":
                    users.add(token)
                    continue

                if normalized_key in group_keys:
                    groups.add(token.lstrip("@+&"))
                    continue

                if token.startswith(("@", "+", "&")):
                    groups.add(token[1:])
                else:
                    users.add(token.lstrip("!"))

        for username in users:
            if not OSSambaUserManager.user_exists(username):
                raise ValueError(
                    f"System user '{username}' does not exist."
                )

            if not SambaUserManager.samba_user_exists(username):
                raise ValueError(
                    f"Samba user '{username}' does not exist."
                )

        for groupname in groups:
            if not groupname:
                continue

            if not OSGroupManager.group_exists(groupname):
                raise ValueError(
                    f"System group '{groupname}' does not exist."
                )

        config[section_name] = updated_config

        self.samba_config_manager.save_smb_conf_to_file()
        self.samba_config_manager.reload_samba_config()
        self.samba_config_manager.parse_smb_conf_to_dict()
