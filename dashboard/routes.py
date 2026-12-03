"""Flask routes and sample-data JSON API endpoints for the RailGuard AI Control Room."""

from flask import abort, jsonify, render_template, request

from . import dashboard_bp
from .sample_data import NAV_GROUPS, build_dashboard_stats, get_initial_state

_STATE = get_initial_state()
_VALID_ALERT_STATUSES = {"Active", "Acknowledged", "Escalated", "Resolved"}


@dashboard_bp.app_context_processor
def inject_navigation():
    """Expose shared navigation groups and active alert count to all templates."""
    active_critical = sum(
        1 for a in _STATE["emergency_alerts"]
        if a["severity"] == "critical" and a["status"] != "Resolved"
    )
    return {
        "nav_groups": NAV_GROUPS,
        "active_critical_count": active_critical,
    }


_ROOT_TEMPLATES = {
    "index.html",
    "monitoring.html",
    "detection.html",
    "alerts.html",
    "analytics.html",
    "reports.html",
    "settings.html",
}


def _render_section(template_name: str, active_nav: str, page_title: str, page_subtitle: str, **context):
    template_path = template_name if template_name in _ROOT_TEMPLATES else f"sections/{template_name}"
    return render_template(
        template_path,
        active_nav=active_nav,
        page_title=page_title,
        page_subtitle=page_subtitle,
        **context,
    )


# ---------------------------------------------------------------------------
# Page Routes (Primary + Extended Control-Room Sections)
# ---------------------------------------------------------------------------

@dashboard_bp.route("/")
def overview():
    live_cams = [c for c in _STATE["cameras"] if c["id"] in {"CAM-04", "CAM-11", "CAM-16", "CAM-01"}]
    return _render_section(
        "index.html",
        active_nav="overview",
        page_title="Dashboard",
        page_subtitle="Corridor A-04 Central-North Mainline • Real-Time Railway Safety Telemetry",
        stats=_STATE["overview_stats"],
        featured_camera=live_cams[0] if live_cams else _STATE["cameras"][0],
        live_cameras=live_cams,
        recent_detections=_STATE["detection_history"][:5],
        alerts=_STATE["emergency_alerts"][:4],
        cameras=_STATE["cameras"][:8],
        track_segments=_STATE["track_segments"],
        activity_data=_STATE["detection_activity"],
        classification_data=_STATE["object_classification"],
    )


@dashboard_bp.route("/monitoring")
@dashboard_bp.route("/live-monitoring")
def live_monitoring():
    cam_map = {c["id"]: c for c in _STATE["cameras"]}
    primary_cameras = [
        {
            "slot": "Camera 01",
            "id": "CAM-01",
            "name": cam_map.get("CAM-01", {}).get("name", "Central Yard North Throat"),
            "location": "Sector A • MP-102.0",
            "stream_url": "/video_feed/CAM-01",
            "protocol": "RTSP / OpenCV MJPEG",
            "status": "standby",
            "resolution": "1920x1080",
            "fps": 0,
        },
        {
            "slot": "Camera 02",
            "id": "CAM-02",
            "name": cam_map.get("CAM-04", {}).get("name", "Redwood Level Crossing #4"),
            "location": "Sector B • MP-118.4",
            "stream_url": "/video_feed/CAM-02",
            "protocol": "RTSP / Thermal + Optical",
            "status": "standby",
            "resolution": "1920x1080",
            "fps": 0,
        },
        {
            "slot": "Camera 03",
            "id": "CAM-03",
            "name": cam_map.get("CAM-11", {}).get("name", "Granite Ridge Cut South"),
            "location": "Sector C • MP-132.7",
            "stream_url": "/video_feed/CAM-03",
            "protocol": "Thermal FLIR",
            "status": "offline",
            "resolution": "1280x720",
            "fps": 0,
        },
    ]
    return _render_section(
        "monitoring.html",
        active_nav="live_monitoring",
        page_title="Live Railway Monitoring Centre",
        page_subtitle="OpenCV & YOLO Surveillance Console • Ready for Backend Stream Binding",
        cameras=primary_cameras,
        event_logs=_STATE["detection_history"][:6],
    )


@dashboard_bp.route("/detection")
@dashboard_bp.route("/ai-detection")
def ai_detection():
    return _render_section(
        "detection.html",
        active_nav="ai_detection",
        page_title="AI Obstacle Detection Centre",
        page_subtitle="YOLOv8x-Rail Inference Calibration, ROI Zones & Confidence Analytics",
        ai_classes=_STATE["ai_classes"],
        cameras=_STATE["cameras"][:6],
    )


@dashboard_bp.route("/track-safety")
def track_safety():
    return _render_section(
        "track_safety.html",
        active_nav="track_safety",
        page_title="Track Safety Monitoring",
        page_subtitle="Interactive Corridor Block Schematic, Interlocks & Speed Restrictions",
        track_segments=_STATE["track_segments"],
        cameras=_STATE["cameras"],
    )


@dashboard_bp.route("/collision-risk")
def collision_risk():
    return _render_section(
        "collision_risk.html",
        active_nav="collision_risk",
        page_title="Collision Risk Prediction",
        page_subtitle="Time-to-Collision (TTC) Predictive Trajectory & Active Train Intercepts",
        risks=_STATE["collision_risks"],
    )


@dashboard_bp.route("/alerts")
def emergency_alerts():
    return _render_section(
        "alerts.html",
        active_nav="emergency_alerts",
        page_title="Emergency Alert Management",
        page_subtitle="Incident Triage, Signal Interlock Overrides & Field Dispatch Queue",
        alerts=_STATE["emergency_alerts"],
    )


@dashboard_bp.route("/braking-simulation")
def braking_simulation():
    return _render_section(
        "braking_simulation.html",
        active_nav="braking_simulation",
        page_title="Braking Simulation",
        page_subtitle="Interactive Emergency Stopping Distance & Rail Adhesion Physics Sandbox",
        risks=_STATE["collision_risks"],
    )


@dashboard_bp.route("/history")
def detection_history():
    return _render_section(
        "detection_history.html",
        active_nav="detection_history",
        page_title="Detection History",
        page_subtitle="Searchable Audit Trail of Historical AI Obstacle Detections",
        history=_STATE["detection_history"],
        cameras=_STATE["cameras"],
    )


@dashboard_bp.route("/analytics")
def analytics_reports():
    return _render_section(
        "analytics.html",
        active_nav="analytics_reports",
        page_title="Analytics",
        page_subtitle="Corridor Risk Trends, Model Evaluation Metrics & Compliance Exports",
        classification_data=_STATE["object_classification"],
        activity_data=_STATE["detection_activity"],
    )


@dashboard_bp.route("/reports")
def reports():
    return _render_section(
        "reports.html",
        active_nav="reports",
        page_title="Reports",
        page_subtitle="Enterprise Safety Digests, AI Audits & Regulator Compliance Archives",
        classification_data=_STATE["object_classification"],
        activity_data=_STATE["detection_activity"],
    )


@dashboard_bp.route("/cameras")
def camera_management():
    return _render_section(
        "camera_management.html",
        active_nav="camera_management",
        page_title="Camera Management",
        page_subtitle="Corridor Sensor Fleet Health, Stream Bitrates & Edge Diagnostics",
        cameras=_STATE["cameras"],
    )


@dashboard_bp.route("/users")
def user_management():
    return _render_section(
        "user_management.html",
        active_nav="user_management",
        page_title="User Management",
        page_subtitle="Control Room Operators, RBAC Permissions & Shift Assignments",
        users=_STATE["users"],
    )


@dashboard_bp.route("/system-health")
def system_health():
    return _render_section(
        "system_health.html",
        active_nav="system_health",
        page_title="System Health Monitoring",
        page_subtitle="Edge Inference Nodes, GPU/VRAM Telemetry & Service Heartbeats",
        nodes=_STATE["system_nodes"],
    )


@dashboard_bp.route("/settings")
def settings():
    return _render_section(
        "settings.html",
        active_nav="settings",
        page_title="Settings",
        page_subtitle="Alert Thresholds, Notification Channels & Control-Room Preferences",
    )


# ---------------------------------------------------------------------------
# JSON API Endpoints for Dashboard Statistics & Interactive UI Controls
# ---------------------------------------------------------------------------

@dashboard_bp.route("/api/health")
def api_health():
    return jsonify({"ok": True, "service": "railguard-dashboard-ui", "mode": "sample-telemetry"})


@dashboard_bp.route("/api/monitoring/status")
def api_monitoring_status():
    """Report live monitoring stream readiness without fabricating video frames."""
    return jsonify({
        "ok": True,
        "stream_connected": False,
        "websocket_url": "/ws/detections",
        "mjpeg_template": "/video_feed/<camera_id>",
        "message": "Video stream endpoint not yet linked to OpenCV/YOLO backend.",
    })


@dashboard_bp.route("/api/stats")
def api_stats():
    """Return full dashboard statistics dictionary."""
    return jsonify({"ok": True, "data": build_dashboard_stats(_STATE)})


@dashboard_bp.route("/api/stats/<metric_key>")
def api_stats_section(metric_key: str):
    """Return a specific subset of dashboard statistics."""
    stats = build_dashboard_stats(_STATE)
    if metric_key not in stats:
        abort(404, description=f"Unknown statistics key: {metric_key}")
    return jsonify({"ok": True, "section": metric_key, "data": stats[metric_key]})


@dashboard_bp.route("/api/overview")
def api_overview():
    return jsonify({
        "ok": True,
        "stats": _STATE["overview_stats"],
        "activity": _STATE["detection_activity"],
        "classification": _STATE["object_classification"],
    })


@dashboard_bp.route("/api/alerts")
def api_alerts():
    severity = request.args.get("severity")
    alerts = _STATE["emergency_alerts"]
    if severity and severity != "all":
        alerts = [a for a in alerts if a["severity"] == severity]
    return jsonify({"ok": True, "count": len(alerts), "alerts": alerts})


@dashboard_bp.route("/api/alerts/<alert_id>/status", methods=["POST"])
def api_update_alert_status(alert_id: str):
    payload = request.get_json(silent=True) or {}
    new_status = payload.get("status", "Acknowledged")
    if new_status not in _VALID_ALERT_STATUSES:
        return jsonify({"ok": False, "error": f"Invalid status '{new_status}'"}), 400
    for alert in _STATE["emergency_alerts"]:
        if alert["id"] == alert_id:
            alert["status"] = new_status
            if new_status == "Resolved":
                alert["severity"] = "resolved"
            return jsonify({"ok": True, "alert": alert})
    return jsonify({"ok": False, "error": "Alert not found"}), 404


@dashboard_bp.route("/api/cameras")
def api_cameras():
    return jsonify({"ok": True, "count": len(_STATE["cameras"]), "cameras": _STATE["cameras"]})


@dashboard_bp.route("/api/detections")
def api_detections():
    """Return historical obstacle detection records for search and logs."""
    return jsonify({"ok": True, "count": len(_STATE["detection_history"]), "detections": _STATE["detection_history"]})


@dashboard_bp.route("/api/system")
def api_system():
    """Return system health telemetry (FPS, CPU, RAM, model status, camera connections)."""
    nodes = _STATE["system_nodes"]
    cameras = _STATE["cameras"]
    avg_fps = round(sum(n["fps"] for n in nodes) / max(len(nodes), 1), 1)
    avg_cpu = round(sum(n["cpu"] for n in nodes) / max(len(nodes), 1), 1)
    avg_ram = round(sum(n["ram"] for n in nodes) / max(len(nodes), 1), 1)
    online_cams = sum(1 for c in cameras if c["status"] != "offline")
    return jsonify({
        "ok": True,
        "system": {
            "fps": avg_fps,
            "cpu_percent": avg_cpu,
            "ram_percent": avg_ram,
            "model_name": "YOLOv8x-Rail-v4.2",
            "model_status": "Standby UI",
            "cameras_online": online_cams,
            "cameras_total": len(cameras),
            "nodes": nodes,
        },
    })


@dashboard_bp.route("/api/cameras/<camera_id>/toggle", methods=["POST"])
def api_toggle_camera(camera_id: str):
    for cam in _STATE["cameras"]:
        if cam["id"] == camera_id:
            if cam["status"] == "offline":
                cam["status"] = "online"
                cam["fps"] = 58
                cam["bitrate"] = "8.8 Mbps"
                cam["latency_ms"] = 17
            else:
                cam["status"] = "offline"
                cam["fps"] = 0
                cam["bitrate"] = "0.0 Mbps"
                cam["latency_ms"] = 0
            return jsonify({"ok": True, "camera": cam})
    return jsonify({"ok": False, "error": "Camera not found"}), 404
