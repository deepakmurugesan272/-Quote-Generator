import os
from pathlib import Path
import sqlite3
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
import requests
import truststore

truststore.inject_into_ssl()

from database import (
    DEFAULT_DB_PATH,
    check_db_health,
    get_recent_quotes,
    init_db,
    save_unique_quote,
)

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"
DUMMYJSON_RANDOM_URL = "https://dummyjson.com/quotes/random"
REQUEST_TIMEOUT_SECONDS = 8


def create_app(test_config: dict | None = None) -> Flask:
    """Create and configure the Flask Quote Generator application."""
    static_folder = str(FRONTEND_DIST_DIR) if FRONTEND_DIST_DIR.exists() else None
    app = Flask(__name__, static_folder=static_folder, static_url_path="")
    CORS(app)

    db_path = os.environ.get("QUOTES_DB_PATH", str(DEFAULT_DB_PATH))
    app.config["DATABASE"] = db_path
    app.config["QUOTE_API_URL"] = os.environ.get(
        "QUOTE_API_URL", DUMMYJSON_RANDOM_URL
    )
    app.config["REQUEST_TIMEOUT"] = REQUEST_TIMEOUT_SECONDS
    if test_config:
        app.config.update(test_config)

    init_db(app.config["DATABASE"])

    @app.get("/api/health")
    def health():
        try:
            saved_quotes = check_db_health(app.config["DATABASE"])
            return (
                jsonify(
                    {
                        "status": "ok",
                        "database": "connected",
                        "saved_quotes": saved_quotes,
                    }
                ),
                200,
            )
        except sqlite3.Error as exc:
            return (
                jsonify(
                    {
                        "status": "error",
                        "database": "unavailable",
                        "error": str(exc),
                    }
                ),
                500,
            )

    @app.get("/api/quote/random")
    def get_random_quote():
        try:
            response = requests.get(
                app.config["QUOTE_API_URL"],
                headers={"User-Agent": "QuoteGenerator/1.0"},
                timeout=app.config["REQUEST_TIMEOUT"],
            )
            response.raise_for_status()
            payload = response.json()
        except requests.Timeout:
            return (
                jsonify(
                    {
                        "error": (
                            "The external quote service timed out. "
                            "Your saved history remains available below."
                        )
                    }
                ),
                504,
            )
        except (requests.RequestException, ValueError):
            return (
                jsonify(
                    {
                        "error": (
                            "Unable to reach the external quote service right now. "
                            "Your saved history remains available below."
                        )
                    }
                ),
                502,
            )

        if not isinstance(payload, dict):
            return (
                jsonify(
                    {"error": "Received an invalid response from the quote API."}
                ),
                502,
            )

        quote_text = payload.get("quote")
        author = payload.get("author")
        if (
            not isinstance(quote_text, str)
            or not quote_text.strip()
            or not isinstance(author, str)
            or not author.strip()
        ):
            return (
                jsonify(
                    {
                        "error": (
                            "The quote API returned incomplete data "
                            "and was not saved."
                        )
                    }
                ),
                502,
            )

        try:
            saved_quote, was_saved = save_unique_quote(
                app.config["DATABASE"], quote_text, author
            )
        except sqlite3.OperationalError as exc:
            if "no such table" in str(exc).lower():
                init_db(app.config["DATABASE"])
                saved_quote, was_saved = save_unique_quote(
                    app.config["DATABASE"], quote_text, author
                )
            else:
                raise

        return jsonify({**saved_quote, "saved": was_saved}), 200

    @app.get("/api/quotes/history")
    def get_quotes_history():
        try:
            quotes, total_saved = get_recent_quotes(app.config["DATABASE"], limit=10)
        except sqlite3.OperationalError as exc:
            if "no such table" in str(exc).lower():
                init_db(app.config["DATABASE"])
                quotes, total_saved = get_recent_quotes(
                    app.config["DATABASE"], limit=10
                )
            else:
                raise
        return jsonify({"quotes": quotes, "total_saved": total_saved}), 200

    @app.errorhandler(404)
    def handle_404(_error):
        return jsonify({"error": "Endpoint not found"}), 404

    if static_folder:
        @app.get("/")
        def serve_index():
            return send_from_directory(static_folder, "index.html")

    return app


if __name__ == "__main__":
    application = create_app()
    port = int(os.environ.get("PORT", "5000"))
    application.run(host="127.0.0.1", port=port, debug=False, threaded=True)
