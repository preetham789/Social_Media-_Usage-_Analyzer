from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd


@dataclass
class DashboardMetrics:
    total_hours: float
    daily_average_minutes: float
    most_used_app: str
    active_days: int
    total_records: int


class UsageAnalytics:
    REQUIRED_COLUMNS = {
        "record_id",
        "usage_date",
        "app_name",
        "category",
        "minutes_spent",
        "session_count",
        "pickups",
    }

    def __init__(self, dataset_path: Path) -> None:
        self.dataset_path = Path(dataset_path)
        self.dataframe = self._load_dataset()

    def _load_dataset(self) -> pd.DataFrame:
        if not self.dataset_path.exists():
            raise FileNotFoundError(f"Dataset not found: {self.dataset_path}")

        dataframe = pd.read_csv(self.dataset_path)
        missing_columns = self.REQUIRED_COLUMNS.difference(dataframe.columns)
        if missing_columns:
            missing = ", ".join(sorted(missing_columns))
            raise ValueError(f"Dataset is missing required columns: {missing}")

        dataframe["usage_date"] = pd.to_datetime(
            dataframe["usage_date"], format="%Y-%m-%d", errors="raise"
        )
        for column in ["minutes_spent", "session_count", "pickups"]:
            dataframe[column] = pd.to_numeric(dataframe[column], errors="raise")

        return dataframe.sort_values(["usage_date", "app_name"]).reset_index(drop=True)

    def refresh(self) -> None:
        self.dataframe = self._load_dataset()

    def available_apps(self) -> list[str]:
        return sorted(self.dataframe["app_name"].dropna().unique().tolist())

    def filter_data(
        self,
        app_name: str = "All",
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> pd.DataFrame:
        filtered = self.dataframe.copy()
        parsed_start = None
        parsed_end = None

        if app_name and app_name != "All":
            filtered = filtered[filtered["app_name"] == app_name]

        if start_date:
            try:
                parsed_start = pd.to_datetime(start_date, format="%Y-%m-%d")
            except ValueError as error:
                raise ValueError("Start date must use the format YYYY-MM-DD.") from error
            filtered = filtered[filtered["usage_date"] >= parsed_start]

        if end_date:
            try:
                parsed_end = pd.to_datetime(end_date, format="%Y-%m-%d")
            except ValueError as error:
                raise ValueError("End date must use the format YYYY-MM-DD.") from error
            filtered = filtered[filtered["usage_date"] <= parsed_end]

        if parsed_start is not None and parsed_end is not None and parsed_start > parsed_end:
            raise ValueError("Start date cannot be later than end date.")

        return filtered.reset_index(drop=True)

    def calculate_metrics(self, dataframe: pd.DataFrame) -> DashboardMetrics:
        if dataframe.empty:
            return DashboardMetrics(
                total_hours=0.0,
                daily_average_minutes=0.0,
                most_used_app="No data",
                active_days=0,
                total_records=0,
            )

        total_minutes = float(dataframe["minutes_spent"].sum())
        daily_totals = dataframe.groupby("usage_date")["minutes_spent"].sum()
        top_app_series = dataframe.groupby("app_name")["minutes_spent"].sum()
        daily_average = float(np.mean(daily_totals.to_numpy())) if not daily_totals.empty else 0.0

        return DashboardMetrics(
            total_hours=round(total_minutes / 60.0, 2),
            daily_average_minutes=round(daily_average, 2),
            most_used_app=str(top_app_series.idxmax()),
            active_days=int(daily_totals.shape[0]),
            total_records=int(len(dataframe.index)),
        )

    def comparison_by_app(self, dataframe: pd.DataFrame) -> pd.DataFrame:
        if dataframe.empty:
            return pd.DataFrame(
                columns=[
                    "app_name",
                    "category",
                    "total_minutes",
                    "average_minutes",
                    "sessions",
                    "pickups",
                ]
            )

        grouped = (
            dataframe.groupby("app_name")
            .agg(
                category=("category", "first"),
                total_minutes=("minutes_spent", "sum"),
                average_minutes=("minutes_spent", "mean"),
                sessions=("session_count", "sum"),
                pickups=("pickups", "sum"),
            )
            .sort_values("total_minutes", ascending=False)
            .reset_index()
        )
        grouped["average_minutes"] = grouped["average_minutes"].round(2)
        return grouped

    def pie_distribution(self, dataframe: pd.DataFrame) -> pd.DataFrame:
        grouped = self.comparison_by_app(dataframe)[["app_name", "total_minutes"]].copy()
        if grouped.empty:
            grouped["percentage"] = pd.Series(dtype="float64")
            return grouped

        total_minutes = grouped["total_minutes"].sum()
        grouped["percentage"] = np.round((grouped["total_minutes"] / total_minutes) * 100, 2)
        return grouped

    def daily_usage(self, dataframe: pd.DataFrame) -> pd.DataFrame:
        if dataframe.empty:
            return pd.DataFrame(columns=["usage_date", "total_minutes"])

        return (
            dataframe.groupby("usage_date")["minutes_spent"]
            .sum()
            .reset_index(name="total_minutes")
            .sort_values("usage_date")
        )
