from __future__ import annotations

import hashlib
import os
from dataclasses import dataclass

try:
    import mysql.connector
    from mysql.connector import Error
except ImportError as import_error:  # pragma: no cover - dependency check
    mysql = None
    Error = Exception
    MYSQL_IMPORT_ERROR = import_error
else:
    MYSQL_IMPORT_ERROR = None


@dataclass(frozen=True)
class DatabaseConfig:
    host: str
    port: int
    user: str
    password: str
    database: str

    @classmethod
    def from_env(cls) -> "DatabaseConfig":
        return cls(
            host=os.getenv("SMA_DB_HOST", "localhost"),
            port=int(os.getenv("SMA_DB_PORT", "3306")),
            user=os.getenv("SMA_DB_USER", "root"),
            password=os.getenv("SMA_DB_PASSWORD", "root"),
            database=os.getenv("SMA_DB_NAME", "social_media_usage_analyzer"),
        )


class DatabaseManager:
    def __init__(self, config: DatabaseConfig | None = None) -> None:
        self.config = config or DatabaseConfig.from_env()

    def _ensure_connector(self) -> None:
        if mysql is None:
            raise RuntimeError(
                "mysql-connector-python is not installed. Install the packages from requirements.txt."
            ) from MYSQL_IMPORT_ERROR

    def _connect_server(self):
        self._ensure_connector()
        return mysql.connector.connect(
            host=self.config.host,
            port=self.config.port,
            user=self.config.user,
            password=self.config.password,
        )

    def _connect_database(self):
        self._ensure_connector()
        return mysql.connector.connect(
            host=self.config.host,
            port=self.config.port,
            user=self.config.user,
            password=self.config.password,
            database=self.config.database,
        )

    def initialize_database(self) -> None:
        connection = None
        cursor = None
        try:
            connection = self._connect_server()
            cursor = connection.cursor()
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{self.config.database}`")
            cursor.execute(f"USE `{self.config.database}`")
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    full_name VARCHAR(120) NOT NULL,
                    email VARCHAR(120) NOT NULL UNIQUE,
                    username VARCHAR(60) NOT NULL UNIQUE,
                    password_hash VARCHAR(64) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            connection.commit()
        except Error as error:
            raise RuntimeError(
                "Unable to connect to MySQL. Check that the server is running and the "
                "database credentials are correct."
            ) from error
        finally:
            if cursor is not None:
                cursor.close()
            if connection is not None and connection.is_connected():
                connection.close()

    def register_user(
        self,
        full_name: str,
        email: str,
        username: str,
        password: str,
    ) -> None:
        self.initialize_database()

        connection = None
        cursor = None
        try:
            connection = self._connect_database()
            cursor = connection.cursor(dictionary=True)
            cursor.execute(
                "SELECT id FROM users WHERE username = %s OR email = %s",
                (username, email),
            )
            if cursor.fetchone():
                raise ValueError("Username or email already exists.")

            cursor.execute(
                """
                INSERT INTO users (full_name, email, username, password_hash)
                VALUES (%s, %s, %s, %s)
                """,
                (full_name, email, username, self._hash_password(password)),
            )
            connection.commit()
        except Error as error:
            raise RuntimeError("The registration details could not be saved to MySQL.") from error
        finally:
            if cursor is not None:
                cursor.close()
            if connection is not None and connection.is_connected():
                connection.close()

    def authenticate_user(self, username: str, password: str) -> dict | None:
        self.initialize_database()

        connection = None
        cursor = None
        try:
            connection = self._connect_database()
            cursor = connection.cursor(dictionary=True)
            cursor.execute(
                """
                SELECT id, full_name, email, username, created_at
                FROM users
                WHERE username = %s AND password_hash = %s
                """,
                (username, self._hash_password(password)),
            )
            return cursor.fetchone()
        except Error as error:
            raise RuntimeError("Login could not be completed because the MySQL query failed.") from error
        finally:
            if cursor is not None:
                cursor.close()
            if connection is not None and connection.is_connected():
                connection.close()

    @staticmethod
    def _hash_password(password: str) -> str:
        return hashlib.sha256(password.encode("utf-8")).hexdigest()
