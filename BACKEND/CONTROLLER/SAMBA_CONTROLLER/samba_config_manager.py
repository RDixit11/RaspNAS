import subprocess


class SambaConfigManager:
    smb_conf = None


    def parse_smb_conf_to_dict(self, file_path = "/etc/samba/smb.conf"):
        config = {}
        current_section = None

        with open(file_path, "r", encoding="utf-8") as file:
            for line in file:
                line = line.strip()

                if not line or line.startswith(("#",";")):
                    continue

                if line.startswith("[") and line.endswith("]"):
                    current_section = line.strip()
                    config[current_section] = {}
                    continue

                if current_section is not None and "=" in line:
                    key, value = line.split("=", 1)
                    config[current_section][key.strip()] = value.strip()

        self.smb_conf = config

    def save_smb_conf_to_file(self, file_path="/etc/samba/smb.conf"):
        if self.smb_conf is None:
            raise ValueError("Failed to load samba config.")

        with open(file_path, "w", encoding="utf-8") as file:
            for section, parameters in self.smb_conf.items():
                file.write(f"{section}\n")

                for key, value in parameters.items():
                    file.write(f"\t{key} = {value}\n")

                file.write("\n")
                


    @staticmethod
    def reload_samba_config():
        process = subprocess.run(
            ["systemctl", "reload", "smbd"],
            capture_output=True,
            text=True
        )

        if process.returncode != 0:
            error = process.stderr.strip() or process.stdout.strip()

            raise RuntimeError(
                f"Failed config reload samba config: {error}"
            )
    


if __name__ == "__main__":
    print(Samba_Controller.samba_user_exists("ro"))


