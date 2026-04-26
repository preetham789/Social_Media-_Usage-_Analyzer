from pathlib import Path

try:
    from social_media_analyzer.ui import SocialMediaApp
except ImportError as error:
    raise SystemExit(
        "Missing dependency. Install the packages from requirements.txt before running the app."
    ) from error


def main() -> None:
    project_root = Path(__file__).resolve().parent
    app = SocialMediaApp(project_root=project_root)
    app.mainloop()


if __name__ == "__main__":
    main()
