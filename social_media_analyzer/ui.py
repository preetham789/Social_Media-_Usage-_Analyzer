from __future__ import annotations

import re
import tkinter as tk
from pathlib import Path
from tkinter import messagebox, ttk

import matplotlib.dates as mdates
from matplotlib.backends.backend_tkagg import FigureCanvasTkAgg
from matplotlib.figure import Figure

from .analytics import DashboardMetrics, UsageAnalytics
from .database import DatabaseManager


class SocialMediaApp(tk.Tk):
    COLORS = {
        "bg": "#0F172A",
        "surface": "#111C34",
        "card": "#172545",
        "hero": "#1D4ED8",
        "accent": "#22C55E",
        "accent_dark": "#16A34A",
        "text": "#E2E8F0",
        "muted": "#94A3B8",
        "warning": "#F59E0B",
        "pink": "#EC4899",
        "cyan": "#06B6D4",
        "border": "#29436C",
        "violet": "#8B5CF6",
    }

    def __init__(self, project_root: Path) -> None:
        super().__init__()
        self.project_root = Path(project_root)
        self.dataset_path = self.project_root / "data" / "social_media_usage.csv"
        self.db_manager = DatabaseManager()
        self.analytics = UsageAnalytics(self.dataset_path)
        self.current_user: dict | None = None

        self.title("Social Media Usage Analyzer")
        self.geometry("1440x920")
        self.minsize(1200, 760)
        self.configure(bg=self.COLORS["bg"])

        self._configure_styles()

        self.container = tk.Frame(self, bg=self.COLORS["bg"])
        self.container.pack(fill="both", expand=True)

        self.frames: dict[str, tk.Frame] = {}
        for frame_class in (SplashFrame, AuthFrame, DashboardFrame):
            frame = frame_class(self.container, self)
            self.frames[frame_class.__name__] = frame
            frame.place(relx=0, rely=0, relwidth=1, relheight=1)

        self.show_frame("SplashFrame")
        self.after(1800, self._finish_loading)

    def _configure_styles(self) -> None:
        style = ttk.Style(self)
        style.theme_use("clam")
        style.configure(
            "Analyzer.Horizontal.TProgressbar",
            troughcolor=self.COLORS["surface"],
            bordercolor=self.COLORS["surface"],
            background=self.COLORS["accent"],
            lightcolor=self.COLORS["accent"],
            darkcolor=self.COLORS["accent"],
            thickness=12,
        )
        style.configure(
            "Analyzer.Treeview",
            background=self.COLORS["card"],
            fieldbackground=self.COLORS["card"],
            foreground=self.COLORS["text"],
            borderwidth=0,
            rowheight=32,
            font=("Segoe UI", 10),
        )
        style.configure(
            "Analyzer.Treeview.Heading",
            background=self.COLORS["surface"],
            foreground=self.COLORS["text"],
            borderwidth=0,
            font=("Segoe UI Semibold", 10),
            relief="flat",
        )
        style.map(
            "Analyzer.Treeview",
            background=[("selected", self.COLORS["hero"])],
            foreground=[("selected", "#FFFFFF")],
        )
        style.configure(
            "Analyzer.TCombobox",
            fieldbackground=self.COLORS["card"],
            foreground=self.COLORS["text"],
            bordercolor=self.COLORS["border"],
            arrowcolor=self.COLORS["text"],
            padding=7,
        )

    def show_frame(self, frame_name: str) -> None:
        frame = self.frames[frame_name]
        if hasattr(frame, "on_show"):
            frame.on_show()
        frame.tkraise()

    def _finish_loading(self) -> None:
        try:
            self.db_manager.initialize_database()
        except RuntimeError as error:
            messagebox.showwarning(
                "MySQL setup required",
                f"{error}\n\nDefault credentials: root / root\n"
                "You can override them with the SMA_DB_* environment variables.",
            )
        self.show_frame("AuthFrame")

    def complete_login(self, user: dict) -> None:
        self.current_user = user
        self.show_frame("DashboardFrame")

    def logout(self) -> None:
        self.current_user = None
        auth_frame = self.frames["AuthFrame"]
        if hasattr(auth_frame, "reset_forms"):
            auth_frame.reset_forms()
        self.show_frame("AuthFrame")


class SplashFrame(tk.Frame):
    def __init__(self, parent: tk.Widget, controller: SocialMediaApp) -> None:
        super().__init__(parent, bg=controller.COLORS["bg"])
        self.controller = controller

        panel = tk.Frame(
            self,
            bg=controller.COLORS["surface"],
            highlightbackground=controller.COLORS["border"],
            highlightthickness=1,
        )
        panel.place(relx=0.5, rely=0.5, anchor="center", width=720, height=360)

        badge = tk.Label(
            panel,
            text="ANALYTICS DASHBOARD",
            bg=controller.COLORS["hero"],
            fg="#FFFFFF",
            font=("Segoe UI Semibold", 11),
            padx=16,
            pady=8,
        )
        badge.pack(anchor="w", padx=36, pady=(36, 18))

        title = tk.Label(
            panel,
            text="Social Media Usage Analyzer",
            bg=controller.COLORS["surface"],
            fg=controller.COLORS["text"],
            font=("Segoe UI Semibold", 28),
        )
        title.pack(anchor="w", padx=36)

        subtitle = tk.Label(
            panel,
            text=(
                "Track daily screen time, compare app usage patterns, and explore "
                "visual insights with charts built from CSV data."
            ),
            bg=controller.COLORS["surface"],
            fg=controller.COLORS["muted"],
            font=("Segoe UI", 12),
            justify="left",
            wraplength=560,
        )
        subtitle.pack(anchor="w", padx=36, pady=(14, 28))

        self.progress = ttk.Progressbar(
            panel,
            style="Analyzer.Horizontal.TProgressbar",
            mode="indeterminate",
            length=520,
        )
        self.progress.pack(anchor="w", padx=36)

        footer = tk.Label(
            panel,
            text="Preparing charts, dataset, and MySQL authentication...",
            bg=controller.COLORS["surface"],
            fg=controller.COLORS["muted"],
            font=("Segoe UI", 11),
        )
        footer.pack(anchor="w", padx=36, pady=(14, 0))

    def on_show(self) -> None:
        self.progress.start(10)


class AuthFrame(tk.Frame):
    EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$")

    def __init__(self, parent: tk.Widget, controller: SocialMediaApp) -> None:
        super().__init__(parent, bg=controller.COLORS["bg"])
        self.controller = controller
        self.active_form = tk.StringVar(value="login")

        self.login_vars = {
            "username": tk.StringVar(),
            "password": tk.StringVar(),
        }
        self.register_vars = {
            "full_name": tk.StringVar(),
            "email": tk.StringVar(),
            "username": tk.StringVar(),
            "password": tk.StringVar(),
            "confirm_password": tk.StringVar(),
        }

        self._build_layout()

    def _build_layout(self) -> None:
        wrapper = tk.Frame(self, bg=self.controller.COLORS["bg"])
        wrapper.pack(fill="both", expand=True, padx=44, pady=36)
        wrapper.grid_columnconfigure(0, weight=3)
        wrapper.grid_columnconfigure(1, weight=2)
        wrapper.grid_rowconfigure(0, weight=1)

        info_panel = tk.Frame(wrapper, bg=self.controller.COLORS["hero"])
        info_panel.grid(row=0, column=0, sticky="nsew", padx=(0, 24))

        title = tk.Label(
            info_panel,
            text="Smart screen time insights for every login",
            bg=self.controller.COLORS["hero"],
            fg="#FFFFFF",
            font=("Segoe UI Semibold", 26),
            justify="left",
            wraplength=420,
        )
        title.pack(anchor="w", padx=34, pady=(40, 18))

        body = tk.Label(
            info_panel,
            text=(
                "Register new users in MySQL, sign in securely, and explore a polished "
                "dashboard with comparison charts, average usage trends, and the most "
                "used social media app."
            ),
            bg=self.controller.COLORS["hero"],
            fg="#DCEAFE",
            font=("Segoe UI", 12),
            justify="left",
            wraplength=430,
        )
        body.pack(anchor="w", padx=34)

        highlights = [
            "MySQL-backed registration and login",
            "CSV dataset with 120 rows",
            "Pandas, NumPy, and Matplotlib analytics",
            "Date filters and app-wise comparisons",
        ]
        for index, item in enumerate(highlights):
            label = tk.Label(
                info_panel,
                text=f"- {item}",
                bg=self.controller.COLORS["hero"],
                fg="#FFFFFF",
                font=("Segoe UI", 11),
                anchor="w",
            )
            label.pack(fill="x", padx=34, pady=((18 if index == 0 else 10), 0))

        form_panel = tk.Frame(
            wrapper,
            bg=self.controller.COLORS["surface"],
            highlightbackground=self.controller.COLORS["border"],
            highlightthickness=1,
        )
        form_panel.grid(row=0, column=1, sticky="nsew")

        header = tk.Label(
            form_panel,
            text="User Authentication",
            bg=self.controller.COLORS["surface"],
            fg=self.controller.COLORS["text"],
            font=("Segoe UI Semibold", 24),
        )
        header.pack(anchor="w", padx=30, pady=(30, 10))

        helper = tk.Label(
            form_panel,
            text="Use the tabs below to register a new account or log in.",
            bg=self.controller.COLORS["surface"],
            fg=self.controller.COLORS["muted"],
            font=("Segoe UI", 11),
        )
        helper.pack(anchor="w", padx=30)

        switcher = tk.Frame(form_panel, bg=self.controller.COLORS["surface"])
        switcher.pack(fill="x", padx=30, pady=20)

        self.login_tab = self._build_tab_button(
            switcher, "Login", lambda: self._show_form("login")
        )
        self.login_tab.pack(side="left", padx=(0, 10))

        self.register_tab = self._build_tab_button(
            switcher, "Register", lambda: self._show_form("register")
        )
        self.register_tab.pack(side="left")

        self.form_area = tk.Frame(form_panel, bg=self.controller.COLORS["surface"])
        self.form_area.pack(fill="both", expand=True, padx=30, pady=(0, 30))

        self.login_form = self._build_login_form()
        self.register_form = self._build_register_form()
        self._show_form("login")

    def _build_tab_button(self, parent: tk.Widget, text: str, command) -> tk.Button:
        return tk.Button(
            parent,
            text=text,
            command=command,
            relief="flat",
            bd=0,
            padx=18,
            pady=10,
            font=("Segoe UI Semibold", 10),
            cursor="hand2",
        )

    def _build_login_form(self) -> tk.Frame:
        frame = tk.Frame(self.form_area, bg=self.controller.COLORS["surface"])

        self._labeled_entry(frame, "Username", self.login_vars["username"]).pack(
            fill="x", pady=(0, 18)
        )
        self._labeled_entry(frame, "Password", self.login_vars["password"], show="*").pack(
            fill="x", pady=(0, 24)
        )

        login_button = self._action_button(
            frame,
            "Login",
            self._handle_login,
            self.controller.COLORS["accent"],
            self.controller.COLORS["accent_dark"],
        )
        login_button.pack(fill="x")

        note = tk.Label(
            frame,
            text="MySQL users are stored in the users table after registration.",
            bg=self.controller.COLORS["surface"],
            fg=self.controller.COLORS["muted"],
            font=("Segoe UI", 10),
            justify="left",
        )
        note.pack(anchor="w", pady=(16, 0))
        return frame

    def _build_register_form(self) -> tk.Frame:
        frame = tk.Frame(self.form_area, bg=self.controller.COLORS["surface"])

        self._labeled_entry(frame, "Full Name", self.register_vars["full_name"]).pack(
            fill="x", pady=(0, 15)
        )
        self._labeled_entry(frame, "Email Address", self.register_vars["email"]).pack(
            fill="x", pady=(0, 15)
        )
        self._labeled_entry(frame, "Username", self.register_vars["username"]).pack(
            fill="x", pady=(0, 15)
        )
        self._labeled_entry(frame, "Password", self.register_vars["password"], show="*").pack(
            fill="x", pady=(0, 15)
        )
        self._labeled_entry(
            frame, "Confirm Password", self.register_vars["confirm_password"], show="*"
        ).pack(fill="x", pady=(0, 24))

        register_button = self._action_button(
            frame,
            "Create Account",
            self._handle_register,
            self.controller.COLORS["pink"],
            "#DB2777",
        )
        register_button.pack(fill="x")

        tip = tk.Label(
            frame,
            text="Validation checks: empty fields, email format, password length, password match.",
            bg=self.controller.COLORS["surface"],
            fg=self.controller.COLORS["muted"],
            font=("Segoe UI", 10),
            wraplength=360,
            justify="left",
        )
        tip.pack(anchor="w", pady=(16, 0))
        return frame

    def _labeled_entry(
        self,
        parent: tk.Widget,
        label_text: str,
        variable: tk.StringVar,
        show: str | None = None,
    ) -> tk.Frame:
        wrapper = tk.Frame(parent, bg=self.controller.COLORS["surface"])
        label = tk.Label(
            wrapper,
            text=label_text,
            bg=self.controller.COLORS["surface"],
            fg=self.controller.COLORS["text"],
            font=("Segoe UI Semibold", 11),
            anchor="w",
        )
        label.pack(anchor="w", pady=(0, 7))

        entry = tk.Entry(
            wrapper,
            textvariable=variable,
            show=show,
            relief="flat",
            bd=0,
            bg=self.controller.COLORS["card"],
            fg=self.controller.COLORS["text"],
            insertbackground=self.controller.COLORS["text"],
            font=("Segoe UI", 11),
        )
        entry.pack(fill="x", ipady=10)
        return wrapper

    def _action_button(
        self,
        parent: tk.Widget,
        text: str,
        command,
        background: str,
        active_background: str,
    ) -> tk.Button:
        return tk.Button(
            parent,
            text=text,
            command=command,
            relief="flat",
            bd=0,
            bg=background,
            activebackground=active_background,
            activeforeground="#FFFFFF",
            fg="#FFFFFF",
            font=("Segoe UI Semibold", 11),
            cursor="hand2",
            padx=12,
            pady=12,
        )

    def _show_form(self, form_name: str) -> None:
        self.active_form.set(form_name)
        self.login_tab.configure(
            bg=(
                self.controller.COLORS["accent"]
                if form_name == "login"
                else self.controller.COLORS["card"]
            ),
            fg="#FFFFFF" if form_name == "login" else self.controller.COLORS["text"],
        )
        self.register_tab.configure(
            bg=(
                self.controller.COLORS["pink"]
                if form_name == "register"
                else self.controller.COLORS["card"]
            ),
            fg="#FFFFFF" if form_name == "register" else self.controller.COLORS["text"],
        )

        self.login_form.pack_forget()
        self.register_form.pack_forget()
        if form_name == "login":
            self.login_form.pack(fill="both", expand=True)
        else:
            self.register_form.pack(fill="both", expand=True)

    def _handle_login(self) -> None:
        username = self.login_vars["username"].get().strip()
        password = self.login_vars["password"].get().strip()

        if not username or not password:
            messagebox.showerror("Validation error", "Username and password are required.")
            return

        try:
            user = self.controller.db_manager.authenticate_user(username, password)
        except RuntimeError as error:
            messagebox.showerror("Database error", str(error))
            return

        if not user:
            messagebox.showerror("Login failed", "Invalid username or password.")
            return

        self.login_vars["password"].set("")
        self.controller.complete_login(user)

    def _handle_register(self) -> None:
        values = {key: variable.get().strip() for key, variable in self.register_vars.items()}

        validation_message = self._validate_registration(values)
        if validation_message:
            messagebox.showerror("Validation error", validation_message)
            return

        try:
            self.controller.db_manager.register_user(
                full_name=values["full_name"],
                email=values["email"],
                username=values["username"],
                password=values["password"],
            )
        except ValueError as error:
            messagebox.showerror("Registration failed", str(error))
            return
        except RuntimeError as error:
            messagebox.showerror("Database error", str(error))
            return

        messagebox.showinfo(
            "Registration successful",
            "Your account has been created. You can now log in with the registered username and password.",
        )
        for variable in self.register_vars.values():
            variable.set("")
        self._show_form("login")

    def _validate_registration(self, values: dict[str, str]) -> str | None:
        if not all(values.values()):
            return "All registration fields are required."
        if len(values["full_name"]) < 3:
            return "Full name must contain at least 3 characters."
        if not self.EMAIL_PATTERN.fullmatch(values["email"]):
            return "Enter a valid email address."
        if len(values["username"]) < 4:
            return "Username must contain at least 4 characters."
        if len(values["password"]) < 6:
            return "Password must contain at least 6 characters."
        if values["password"] != values["confirm_password"]:
            return "Password and confirm password must match."
        return None

    def reset_forms(self) -> None:
        for variable in self.login_vars.values():
            variable.set("")
        for variable in self.register_vars.values():
            variable.set("")
        self._show_form("login")


class DashboardFrame(tk.Frame):
    def __init__(self, parent: tk.Widget, controller: SocialMediaApp) -> None:
        super().__init__(parent, bg=controller.COLORS["bg"])
        self.controller = controller
        self.app_filter = tk.StringVar(value="All")
        self.start_date = tk.StringVar()
        self.end_date = tk.StringVar()
        self.greeting_var = tk.StringVar(value="Welcome")
        self.records_var = tk.StringVar(value="Records shown: 0")

        self.metric_vars = {
            "Total Screen Time": tk.StringVar(value="0.0 hrs"),
            "Daily Average": tk.StringVar(value="0.0 min"),
            "Most Used App": tk.StringVar(value="No data"),
            "Active Days": tk.StringVar(value="0"),
        }

        self.bar_canvas: FigureCanvasTkAgg | None = None
        self.pie_canvas: FigureCanvasTkAgg | None = None
        self.daily_canvas: FigureCanvasTkAgg | None = None

        self._build_layout()

    def _build_layout(self) -> None:
        self.grid_rowconfigure(3, weight=1)
        self.grid_columnconfigure(0, weight=1)

        header = tk.Frame(self, bg=self.controller.COLORS["bg"])
        header.grid(row=0, column=0, sticky="ew", padx=28, pady=(24, 18))
        header.grid_columnconfigure(0, weight=1)

        title = tk.Label(
            header,
            text="Usage Dashboard",
            bg=self.controller.COLORS["bg"],
            fg=self.controller.COLORS["text"],
            font=("Segoe UI Semibold", 28),
        )
        title.grid(row=0, column=0, sticky="w")

        subtitle = tk.Label(
            header,
            textvariable=self.greeting_var,
            bg=self.controller.COLORS["bg"],
            fg=self.controller.COLORS["muted"],
            font=("Segoe UI", 12),
        )
        subtitle.grid(row=1, column=0, sticky="w", pady=(6, 0))

        logout_button = tk.Button(
            header,
            text="Logout",
            command=self.controller.logout,
            relief="flat",
            bd=0,
            bg=self.controller.COLORS["pink"],
            activebackground="#DB2777",
            activeforeground="#FFFFFF",
            fg="#FFFFFF",
            font=("Segoe UI Semibold", 11),
            padx=18,
            pady=10,
            cursor="hand2",
        )
        logout_button.grid(row=0, column=1, rowspan=2, sticky="e")

        filter_card = self._card(self)
        filter_card.grid(row=1, column=0, sticky="ew", padx=28)
        for column_index in range(7):
            filter_card.grid_columnconfigure(column_index, weight=1 if column_index < 5 else 0)

        tk.Label(
            filter_card,
            text="Filters",
            bg=self.controller.COLORS["card"],
            fg=self.controller.COLORS["text"],
            font=("Segoe UI Semibold", 16),
        ).grid(row=0, column=0, sticky="w", padx=20, pady=(18, 4))

        tk.Label(
            filter_card,
            textvariable=self.records_var,
            bg=self.controller.COLORS["card"],
            fg=self.controller.COLORS["muted"],
            font=("Segoe UI", 10),
        ).grid(row=0, column=6, sticky="e", padx=20, pady=(18, 4))

        self._filter_field(filter_card, "App Name", 1, 0)
        self.app_combo = ttk.Combobox(
            filter_card,
            textvariable=self.app_filter,
            state="readonly",
            style="Analyzer.TCombobox",
        )
        self.app_combo.grid(row=2, column=0, sticky="ew", padx=20, pady=(0, 20))

        self._filter_field(filter_card, "Start Date", 1, 1)
        self._date_entry(filter_card, self.start_date).grid(
            row=2, column=1, sticky="ew", padx=12, pady=(0, 20)
        )

        self._filter_field(filter_card, "End Date", 1, 2)
        self._date_entry(filter_card, self.end_date).grid(
            row=2, column=2, sticky="ew", padx=12, pady=(0, 20)
        )

        self._filter_field(filter_card, "Format", 1, 3)
        tk.Label(
            filter_card,
            text="YYYY-MM-DD",
            bg=self.controller.COLORS["card"],
            fg=self.controller.COLORS["text"],
            font=("Segoe UI", 11),
        ).grid(row=2, column=3, sticky="w", padx=12, pady=(0, 20))

        refresh_button = tk.Button(
            filter_card,
            text="Apply Filters",
            command=self.refresh_dashboard,
            relief="flat",
            bd=0,
            bg=self.controller.COLORS["accent"],
            activebackground=self.controller.COLORS["accent_dark"],
            activeforeground="#FFFFFF",
            fg="#FFFFFF",
            font=("Segoe UI Semibold", 10),
            padx=14,
            pady=10,
            cursor="hand2",
        )
        refresh_button.grid(row=2, column=5, sticky="e", padx=(10, 8), pady=(0, 20))

        reset_button = tk.Button(
            filter_card,
            text="Reset",
            command=self.reset_filters,
            relief="flat",
            bd=0,
            bg=self.controller.COLORS["cyan"],
            activebackground="#0891B2",
            activeforeground="#FFFFFF",
            fg="#FFFFFF",
            font=("Segoe UI Semibold", 10),
            padx=18,
            pady=10,
            cursor="hand2",
        )
        reset_button.grid(row=2, column=6, sticky="e", padx=(8, 20), pady=(0, 20))

        metrics_row = tk.Frame(self, bg=self.controller.COLORS["bg"])
        metrics_row.grid(row=2, column=0, sticky="ew", padx=28, pady=18)
        for index in range(4):
            metrics_row.grid_columnconfigure(index, weight=1)

        card_colors = [
            self.controller.COLORS["hero"],
            self.controller.COLORS["accent"],
            self.controller.COLORS["pink"],
            self.controller.COLORS["warning"],
        ]

        for index, (title_text, variable) in enumerate(self.metric_vars.items()):
            padx = (0, 0) if index == 0 else (10, 0)
            card = tk.Frame(metrics_row, bg=card_colors[index], padx=18, pady=18)
            card.grid(row=0, column=index, sticky="nsew", padx=padx)
            tk.Label(
                card,
                text=title_text,
                bg=card_colors[index],
                fg="#F8FAFC",
                font=("Segoe UI", 11),
            ).pack(anchor="w")
            tk.Label(
                card,
                textvariable=variable,
                bg=card_colors[index],
                fg="#FFFFFF",
                font=("Segoe UI Semibold", 24),
            ).pack(anchor="w", pady=(12, 0))

        content = tk.Frame(self, bg=self.controller.COLORS["bg"])
        content.grid(row=3, column=0, sticky="nsew", padx=28, pady=(0, 24))
        content.grid_rowconfigure(0, weight=1)
        content.grid_rowconfigure(1, weight=1)
        content.grid_columnconfigure(0, weight=1)
        content.grid_columnconfigure(1, weight=1)

        self.bar_card = self._chart_card(content, "App Usage Comparison")
        self.bar_card.grid(row=0, column=0, sticky="nsew", padx=(0, 10), pady=(0, 10))

        self.pie_card = self._chart_card(content, "Usage Share Pie Chart")
        self.pie_card.grid(row=0, column=1, sticky="nsew", padx=(10, 0), pady=(0, 10))

        self.daily_card = self._chart_card(content, "Daily Average Usage Trend")
        self.daily_card.grid(row=1, column=0, sticky="nsew", padx=(0, 10), pady=(10, 0))

        table_card = self._chart_card(content, "App Summary Table")
        table_card.grid(row=1, column=1, sticky="nsew", padx=(10, 0), pady=(10, 0))

        table_columns = ("app", "category", "total", "average", "sessions", "pickups")
        self.summary_table = ttk.Treeview(
            table_card,
            columns=table_columns,
            show="headings",
            style="Analyzer.Treeview",
        )
        headings = {
            "app": "App",
            "category": "Category",
            "total": "Total Minutes",
            "average": "Avg Minutes",
            "sessions": "Sessions",
            "pickups": "Pickups",
        }
        for column, text in headings.items():
            self.summary_table.heading(column, text=text)
            self.summary_table.column(column, anchor="center", width=100)

        table_scroll = ttk.Scrollbar(
            table_card, orient="vertical", command=self.summary_table.yview
        )
        self.summary_table.configure(yscrollcommand=table_scroll.set)
        self.summary_table.pack(side="left", fill="both", expand=True, padx=(20, 0), pady=(0, 20))
        table_scroll.pack(side="right", fill="y", padx=(0, 20), pady=(0, 20))

    def _card(self, parent: tk.Widget) -> tk.Frame:
        return tk.Frame(
            parent,
            bg=self.controller.COLORS["card"],
            highlightbackground=self.controller.COLORS["border"],
            highlightthickness=1,
        )

    def _chart_card(self, parent: tk.Widget, title: str) -> tk.Frame:
        card = self._card(parent)
        tk.Label(
            card,
            text=title,
            bg=self.controller.COLORS["card"],
            fg=self.controller.COLORS["text"],
            font=("Segoe UI Semibold", 16),
        ).pack(anchor="w", padx=20, pady=(18, 8))
        return card

    def _filter_field(
        self, parent: tk.Widget, label_text: str, row: int, column: int
    ) -> None:
        tk.Label(
            parent,
            text=label_text,
            bg=self.controller.COLORS["card"],
            fg=self.controller.COLORS["muted"],
            font=("Segoe UI Semibold", 10),
        ).grid(row=row, column=column, sticky="w", padx=20 if column == 0 else 12)

    def _date_entry(self, parent: tk.Widget, variable: tk.StringVar) -> tk.Entry:
        return tk.Entry(
            parent,
            textvariable=variable,
            relief="flat",
            bd=0,
            bg=self.controller.COLORS["surface"],
            fg=self.controller.COLORS["text"],
            insertbackground=self.controller.COLORS["text"],
            font=("Segoe UI", 11),
        )

    def on_show(self) -> None:
        user = self.controller.current_user or {"full_name": "User"}
        self.greeting_var.set(
            f"Welcome, {user['full_name']}  |  Explore app comparison, averages, and charts"
        )
        self.controller.analytics.refresh()
        app_options = ["All"] + self.controller.analytics.available_apps()
        self.app_combo["values"] = app_options
        if self.app_filter.get() not in app_options:
            self.app_filter.set("All")
        self.refresh_dashboard()

    def reset_filters(self) -> None:
        self.app_filter.set("All")
        self.start_date.set("")
        self.end_date.set("")
        self.refresh_dashboard()

    def refresh_dashboard(self) -> None:
        try:
            filtered = self.controller.analytics.filter_data(
                app_name=self.app_filter.get(),
                start_date=self.start_date.get().strip() or None,
                end_date=self.end_date.get().strip() or None,
            )
        except ValueError as error:
            messagebox.showerror("Filter error", str(error))
            return

        metrics = self.controller.analytics.calculate_metrics(filtered)
        comparison = self.controller.analytics.comparison_by_app(filtered)
        pie_data = self.controller.analytics.pie_distribution(filtered)
        daily_data = self.controller.analytics.daily_usage(filtered)

        self._update_metrics(metrics)
        self.records_var.set(f"Records shown: {metrics.total_records}")
        self._render_bar_chart(comparison)
        self._render_pie_chart(pie_data)
        self._render_daily_chart(daily_data)
        self._populate_table(comparison)

    def _update_metrics(self, metrics: DashboardMetrics) -> None:
        self.metric_vars["Total Screen Time"].set(f"{metrics.total_hours:.2f} hrs")
        self.metric_vars["Daily Average"].set(f"{metrics.daily_average_minutes:.2f} min")
        self.metric_vars["Most Used App"].set(metrics.most_used_app)
        self.metric_vars["Active Days"].set(str(metrics.active_days))

    def _render_bar_chart(self, comparison) -> None:
        if self.bar_canvas is not None:
            self.bar_canvas.get_tk_widget().destroy()

        figure = Figure(figsize=(5.4, 3.3), dpi=100, facecolor=self.controller.COLORS["card"])
        axis = figure.add_subplot(111)
        axis.set_facecolor(self.controller.COLORS["card"])

        if comparison.empty:
            axis.text(0.5, 0.5, "No data available", ha="center", va="center", color="#FFFFFF")
        else:
            top_apps = comparison.head(6)
            colors = [
                self.controller.COLORS["hero"],
                self.controller.COLORS["accent"],
                self.controller.COLORS["pink"],
                self.controller.COLORS["warning"],
                self.controller.COLORS["cyan"],
                self.controller.COLORS["violet"],
            ]
            axis.bar(top_apps["app_name"], top_apps["total_minutes"], color=colors[: len(top_apps)])
            axis.set_ylabel("Minutes", color=self.controller.COLORS["text"])
            axis.tick_params(axis="x", rotation=25, colors=self.controller.COLORS["text"])
            axis.tick_params(axis="y", colors=self.controller.COLORS["text"])

        axis.spines["bottom"].set_color(self.controller.COLORS["border"])
        axis.spines["left"].set_color(self.controller.COLORS["border"])
        axis.spines["top"].set_visible(False)
        axis.spines["right"].set_visible(False)
        axis.set_title("Top apps by total usage", color=self.controller.COLORS["text"])
        figure.tight_layout()

        self.bar_canvas = FigureCanvasTkAgg(figure, master=self.bar_card)
        self.bar_canvas.draw()
        self.bar_canvas.get_tk_widget().pack(fill="both", expand=True, padx=14, pady=(0, 14))

    def _render_pie_chart(self, pie_data) -> None:
        if self.pie_canvas is not None:
            self.pie_canvas.get_tk_widget().destroy()

        figure = Figure(figsize=(5.2, 3.3), dpi=100, facecolor=self.controller.COLORS["card"])
        axis = figure.add_subplot(111)
        axis.set_facecolor(self.controller.COLORS["card"])

        if pie_data.empty:
            axis.text(0.5, 0.5, "No data available", ha="center", va="center", color="#FFFFFF")
        else:
            top_apps = pie_data.head(6)
            colors = [
                self.controller.COLORS["hero"],
                self.controller.COLORS["accent"],
                self.controller.COLORS["pink"],
                self.controller.COLORS["warning"],
                self.controller.COLORS["cyan"],
                self.controller.COLORS["violet"],
            ]
            axis.pie(
                top_apps["total_minutes"],
                labels=top_apps["app_name"],
                autopct="%1.1f%%",
                startangle=90,
                colors=colors[: len(top_apps)],
                textprops={"color": self.controller.COLORS["text"], "fontsize": 9},
                wedgeprops={"linewidth": 1, "edgecolor": self.controller.COLORS["card"]},
            )
            axis.axis("equal")
        axis.set_title("App share of total screen time", color=self.controller.COLORS["text"])
        figure.tight_layout()

        self.pie_canvas = FigureCanvasTkAgg(figure, master=self.pie_card)
        self.pie_canvas.draw()
        self.pie_canvas.get_tk_widget().pack(fill="both", expand=True, padx=14, pady=(0, 14))

    def _render_daily_chart(self, daily_data) -> None:
        if self.daily_canvas is not None:
            self.daily_canvas.get_tk_widget().destroy()

        figure = Figure(figsize=(5.4, 3.3), dpi=100, facecolor=self.controller.COLORS["card"])
        axis = figure.add_subplot(111)
        axis.set_facecolor(self.controller.COLORS["card"])

        if daily_data.empty:
            axis.text(0.5, 0.5, "No data available", ha="center", va="center", color="#FFFFFF")
        else:
            average_value = daily_data["total_minutes"].mean()
            axis.plot(
                daily_data["usage_date"],
                daily_data["total_minutes"],
                color=self.controller.COLORS["cyan"],
                marker="o",
                linewidth=2.5,
            )
            axis.axhline(
                average_value,
                color=self.controller.COLORS["warning"],
                linestyle="--",
                linewidth=1.8,
                label=f"Average {average_value:.1f} min",
            )
            legend = axis.legend(
                facecolor=self.controller.COLORS["surface"],
                edgecolor=self.controller.COLORS["border"],
            )
            if legend is not None:
                for text in legend.get_texts():
                    text.set_color(self.controller.COLORS["text"])
            axis.xaxis.set_major_formatter(mdates.DateFormatter("%d %b"))
            axis.tick_params(axis="x", rotation=30, colors=self.controller.COLORS["text"])
            axis.tick_params(axis="y", colors=self.controller.COLORS["text"])
            axis.set_ylabel("Minutes", color=self.controller.COLORS["text"])

        axis.spines["bottom"].set_color(self.controller.COLORS["border"])
        axis.spines["left"].set_color(self.controller.COLORS["border"])
        axis.spines["top"].set_visible(False)
        axis.spines["right"].set_visible(False)
        axis.set_title("Daily totals with average line", color=self.controller.COLORS["text"])
        figure.tight_layout()

        self.daily_canvas = FigureCanvasTkAgg(figure, master=self.daily_card)
        self.daily_canvas.draw()
        self.daily_canvas.get_tk_widget().pack(fill="both", expand=True, padx=14, pady=(0, 14))

    def _populate_table(self, comparison) -> None:
        for item in self.summary_table.get_children():
            self.summary_table.delete(item)

        for _, row in comparison.iterrows():
            self.summary_table.insert(
                "",
                "end",
                values=(
                    row["app_name"],
                    row["category"],
                    int(row["total_minutes"]),
                    f"{row['average_minutes']:.2f}",
                    int(row["sessions"]),
                    int(row["pickups"]),
                ),
            )
