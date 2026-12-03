"""Main Flask application entry point for the AI Railway Safety & Obstacle Detection Dashboard."""

import os
from flask import Flask, jsonify, render_template, request

from dashboard import dashboard_bp
from dashboard.sample_data import build_dashboard_stats, get_initial_state

# Sample dashboard statistics dictionary (Phase 1 UI placeholder data)
DASHBOARD_STATS = build_dashboard_stats(get_initial_state())


def _wants_json_error() -> bool:
    """Return True when the request targets an API route or prefers JSON."""
    if request.path.startswith("/api/"):
        return True
    best = request.accept_mimetypes.best_match(["application/json", "text/html"])
    return best == "application/json" and request.accept_mimetypes[best] > request.accept_mimetypes["text/html"]


def _register_error_handlers(app: Flask) -> None:
    """Register centralized HTTP and server error handlers."""

    def _handle_http_error(status_code: int, title: str, message: str):
        if _wants_json_error():
            return jsonify({
                "ok": False,
                "status_code": status_code,
                "error": title,
                "message": message,
                "path": request.path,
            }), status_code

        return render_template(
            "sections/error.html",
            active_nav="",
            page_title=f"Error {status_code}",
            page_subtitle="RailGuard Control Room Request Handler",
            status_code=status_code,
            error_title=title,
            error_message=message,
            request_path=request.path,
        ), status_code

    @app.errorhandler(400)
    def bad_request(err):
        return _handle_http_error(400, "Bad Request", getattr(err, "description", "Invalid request payload."))

    @app.errorhandler(404)
    def not_found(err):
        return _handle_http_error(404, "Route or Resource Not Found", getattr(err, "description", "The requested control-room route does not exist."))

    @app.errorhandler(405)
    def method_not_allowed(err):
        return _handle_http_error(405, "Method Not Allowed", getattr(err, "description", "HTTP method is not permitted for this endpoint."))

    @app.errorhandler(500)
    def internal_server_error(err):
        app.logger.exception("Unhandled dashboard server error: %s", err)
        return _handle_http_error(500, "Internal Server Error", "An unexpected error occurred in the dashboard backend.")


def create_app() -> Flask:
    """Application factory configuring static/template folders, blueprints, and error handlers."""
    app = Flask(
        __name__,
        template_folder="templates",
        static_folder="static",
    )
    app.config["SECRET_KEY"] = os.environ.get("RAILGUARD_SECRET_KEY", "railguard-control-room-ui-dev")
    app.config["JSON_SORT_KEYS"] = False

    app.register_blueprint(dashboard_bp)
    _register_error_handlers(app)
    return app


app = create_app()

if __name__ == "__main__":
    app.run(
        host=os.environ.get("FLASK_HOST", "127.0.0.1"),
        port=int(os.environ.get("FLASK_PORT", "5000")),
        debug=os.environ.get("FLASK_DEBUG", "true").lower() == "true",
    )
