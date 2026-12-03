"""Sample telemetry, detection, camera, and safety datasets for the RailGuard AI UI."""

from copy import deepcopy

NAV_GROUPS = [
    {
        "label": "COMMAND & MONITORING",
        "items": [
            {"id": "overview", "label": "Dashboard", "endpoint": "dashboard.overview", "icon": "fa-solid fa-gauge-high"},
            {"id": "live_monitoring", "label": "Live Monitoring", "endpoint": "dashboard.live_monitoring", "icon": "fa-solid fa-video", "badge": "LIVE", "badge_tone": "green"},
            {"id": "ai_detection", "label": "AI Detection Centre", "endpoint": "dashboard.ai_detection", "icon": "fa-solid fa-microchip"},
            {"id": "track_safety", "label": "Track Safety", "endpoint": "dashboard.track_safety", "icon": "fa-solid fa-road"},
        ],
    },
    {
        "label": "RISK & INTERVENTION",
        "items": [
            {"id": "collision_risk", "label": "Collision Prediction", "endpoint": "dashboard.collision_risk", "icon": "fa-solid fa-crosshairs"},
            {"id": "emergency_alerts", "label": "Emergency Alerts", "endpoint": "dashboard.emergency_alerts", "icon": "fa-solid fa-triangle-exclamation", "badge": "3", "badge_tone": "red"},
            {"id": "braking_simulation", "label": "Braking Simulation", "endpoint": "dashboard.braking_simulation", "icon": "fa-solid fa-stopwatch"},
        ],
    },
    {
        "label": "INTELLIGENCE & REPORTS",
        "items": [
            {"id": "detection_history", "label": "Detection History", "endpoint": "dashboard.detection_history", "icon": "fa-solid fa-clock-rotate-left"},
            {"id": "analytics_reports", "label": "Analytics", "endpoint": "dashboard.analytics_reports", "icon": "fa-solid fa-chart-line"},
            {"id": "reports", "label": "Reports", "endpoint": "dashboard.reports", "icon": "fa-solid fa-file-shield"},
        ],
    },
    {
        "label": "SYSTEM & ADMIN",
        "items": [
            {"id": "camera_management", "label": "Camera Management", "endpoint": "dashboard.camera_management", "icon": "fa-solid fa-camera"},
            {"id": "user_management", "label": "User Management", "endpoint": "dashboard.user_management", "icon": "fa-solid fa-users-gear"},
            {"id": "settings", "label": "Settings", "endpoint": "dashboard.settings", "icon": "fa-solid fa-sliders"},
        ],
    },
]

OVERVIEW_STATS = [
    {
        "id": "total_objects",
        "label": "Total Objects Detected",
        "value": "14,892",
        "delta": "+6.4%",
        "delta_label": "vs last 24h",
        "tone": "blue",
        "icon": "fa-solid fa-layer-group",
        "subtext": "1,248 verified obstructions • 13,644 ambient clears",
    },
    {
        "id": "critical_alerts",
        "label": "Critical Alerts",
        "value": "3",
        "delta": "2 Unack",
        "delta_label": "Active corridor holds",
        "tone": "red",
        "icon": "fa-solid fa-triangle-exclamation",
        "subtext": "MP-118 Crossing • MP-132 Rockfall • MP-141 Animal",
    },
    {
        "id": "active_cameras",
        "label": "Active Cameras",
        "value": "22 / 24",
        "delta": "91.7%",
        "delta_label": "2 degraded / offline",
        "tone": "green",
        "icon": "fa-solid fa-video",
        "subtext": "18 Optical HD • 4 Thermal FLIR • 2 Maintenance",
    },
    {
        "id": "safe_track_status",
        "label": "Safe Track Status",
        "value": "88.5%",
        "delta": "42.5 km",
        "delta_label": "of 48.0 km nominal",
        "tone": "orange",
        "icon": "fa-solid fa-shield-halved",
        "subtext": "2 Caution Speed Zones • 1 Signal Hold Interlock",
    },
    {
        "id": "avg_confidence",
        "label": "Average Detection Confidence",
        "value": "96.4%",
        "delta": "+0.8%",
        "delta_label": "YOLOv8x-Rail FP16",
        "tone": "green",
        "icon": "fa-solid fa-bullseye",
        "subtext": "False positive rate: 0.41% across 48h window",
    },
    {
        "id": "system_fps",
        "label": "System FPS",
        "value": "58.2",
        "delta": "17.1 ms",
        "delta_label": "Avg inference latency",
        "tone": "blue",
        "icon": "fa-solid fa-bolt",
        "subtext": "4 Edge Orin AGX nodes synchronized",
    },
]

DETECTION_ACTIVITY_DATA = {
    "1H": {
        "labels": ["18:25", "18:30", "18:35", "18:40", "18:45", "18:50", "18:55", "19:00", "19:05", "19:10", "19:15", "19:20"],
        "detections": [18, 24, 21, 31, 45, 38, 29, 34, 52, 47, 41, 49],
        "critical": [0, 0, 1, 0, 2, 1, 0, 0, 2, 1, 1, 3],
    },
    "24H": {
        "labels": ["00:00", "02:00", "04:00", "06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "19:00"],
        "detections": [42, 31, 28, 64, 118, 146, 132, 121, 159, 174, 168],
        "critical": [1, 0, 0, 1, 2, 3, 2, 1, 4, 3, 3],
    },
    "7D": {
        "labels": ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Today"],
        "detections": [1840, 2110, 1950, 1780, 2320, 2410, 2482],
        "critical": [9, 12, 8, 7, 15, 11, 14],
    },
}

OBJECT_CLASSIFICATION_DATA = {
    "labels": ["Vehicle", "Pedestrian", "Livestock / Wildlife", "Fallen Tree / Debris", "Rockslide / Boulder", "Maintenance Crew"],
    "counts": [412, 286, 319, 124, 68, 189],
    "colors": ["#ef4444", "#f97316", "#f59e0b", "#38bdf8", "#a855f7", "#10b981"],
}

EMERGENCY_ALERTS = [
    {
        "id": "ALT-9042",
        "severity": "critical",
        "status": "Active",
        "title": "Stalled Heavy Vehicle on Level Crossing",
        "object_class": "Vehicle (Truck)",
        "confidence": 98.4,
        "camera_id": "CAM-04",
        "sector": "Sector B • MP-118.4",
        "distance_m": 420,
        "ttc_sec": 14.2,
        "train_id": "EXP-408",
        "timestamp": "19:18:42",
        "recommended_action": "Trigger Emergency Brake Interlock & Drop Crossing Barrier",
    },
    {
        "id": "ALT-9041",
        "severity": "critical",
        "status": "Active",
        "title": "Boulder Intrusion on Right-of-Way Track 1",
        "object_class": "Rockslide / Boulder",
        "confidence": 95.8,
        "camera_id": "CAM-11",
        "sector": "Sector C • MP-132.7",
        "distance_m": 690,
        "ttc_sec": 24.6,
        "train_id": "FRT-219",
        "timestamp": "19:14:15",
        "recommended_action": "Hold Signal S-131 Red & Dispatch Track Crew",
    },
    {
        "id": "ALT-9040",
        "severity": "critical",
        "status": "Acknowledged",
        "title": "Large Wildlife Herd Crossing Mainline",
        "object_class": "Livestock / Wildlife",
        "confidence": 93.1,
        "camera_id": "CAM-16",
        "sector": "Sector D • MP-141.2",
        "distance_m": 980,
        "ttc_sec": 36.8,
        "train_id": "EMU-112",
        "timestamp": "19:09:03",
        "recommended_action": "Impose 40 km/h Caution Speed & Activate Acoustic Deterrent",
    },
    {
        "id": "ALT-9039",
        "severity": "warning",
        "status": "Acknowledged",
        "title": "Pedestrian Near Track Perimeter Fence",
        "object_class": "Pedestrian",
        "confidence": 91.2,
        "camera_id": "CAM-02",
        "sector": "Sector A • MP-106.9",
        "distance_m": 1240,
        "ttc_sec": 52.0,
        "train_id": "LOC-084",
        "timestamp": "18:56:29",
        "recommended_action": "Monitor Perimeter ROI & Sound Platform Warning",
    },
    {
        "id": "ALT-9038",
        "severity": "warning",
        "status": "Resolved",
        "title": "Fallen Branch Detected on Overhead Clearance",
        "object_class": "Fallen Tree / Debris",
        "confidence": 89.7,
        "camera_id": "CAM-08",
        "sector": "Sector B • MP-123.1",
        "distance_m": 1500,
        "ttc_sec": 68.5,
        "train_id": "None",
        "timestamp": "18:41:11",
        "recommended_action": "Cleared by Maintenance Unit M-04",
    },
    {
        "id": "ALT-9037",
        "severity": "resolved",
        "status": "Resolved",
        "title": "Authorized Maintenance Crew Verified in Zone",
        "object_class": "Maintenance Crew",
        "confidence": 97.6,
        "camera_id": "CAM-06",
        "sector": "Sector B • MP-120.5",
        "distance_m": 820,
        "ttc_sec": 99.0,
        "train_id": "None",
        "timestamp": "18:19:44",
        "recommended_action": "Permit Token #PT-882 Validated",
    },
]

CAMERAS = [
    {"id": "CAM-01", "name": "Central Yard North Throat", "sector": "Sector A", "milepost": "MP-102.0", "type": "Optical 4K", "resolution": "3840x2160", "fps": 60, "bitrate": "12.4 Mbps", "status": "online", "latency_ms": 14, "night_vision": True, "active_detections": 1, "detection_label": "Maintenance Crew", "confidence": 96.2, "distance_m": 310},
    {"id": "CAM-02", "name": "Oakridge Station Approach", "sector": "Sector A", "milepost": "MP-106.9", "type": "Optical + IR", "resolution": "2560x1440", "fps": 58, "bitrate": "8.9 Mbps", "status": "online", "latency_ms": 16, "night_vision": True, "active_detections": 1, "detection_label": "Pedestrian", "confidence": 91.2, "distance_m": 1240},
    {"id": "CAM-04", "name": "Redwood Level Crossing #4", "sector": "Sector B", "milepost": "MP-118.4", "type": "Optical + Thermal", "resolution": "3840x2160", "fps": 60, "bitrate": "14.1 Mbps", "status": "critical", "latency_ms": 13, "night_vision": True, "active_detections": 2, "detection_label": "Vehicle (Truck)", "confidence": 98.4, "distance_m": 420},
    {"id": "CAM-06", "name": "Riverbend Viaduct Span", "sector": "Sector B", "milepost": "MP-120.5", "type": "Optical HD", "resolution": "1920x1080", "fps": 59, "bitrate": "7.2 Mbps", "status": "online", "latency_ms": 18, "night_vision": False, "active_detections": 0, "detection_label": "Track Clear", "confidence": 99.1, "distance_m": 0},
    {"id": "CAM-08", "name": "Pinecut Embankment East", "sector": "Sector B", "milepost": "MP-123.1", "type": "Optical + IR", "resolution": "2560x1440", "fps": 57, "bitrate": "8.4 Mbps", "status": "online", "latency_ms": 19, "night_vision": True, "active_detections": 0, "detection_label": "Track Clear", "confidence": 98.8, "distance_m": 0},
    {"id": "CAM-11", "name": "Granite Ridge Cut South", "sector": "Sector C", "milepost": "MP-132.7", "type": "Thermal FLIR", "resolution": "1920x1080", "fps": 54, "bitrate": "6.8 Mbps", "status": "critical", "latency_ms": 21, "night_vision": True, "active_detections": 1, "detection_label": "Boulder", "confidence": 95.8, "distance_m": 690},
    {"id": "CAM-12", "name": "Granite Tunnel Portal West", "sector": "Sector C", "milepost": "MP-135.0", "type": "Thermal + LiDAR", "resolution": "2560x1440", "fps": 32, "bitrate": "4.1 Mbps", "status": "degraded", "latency_ms": 48, "night_vision": True, "active_detections": 0, "detection_label": "Low Visibility", "confidence": 87.5, "distance_m": 0},
    {"id": "CAM-16", "name": "Meadow Valley Open Curve", "sector": "Sector D", "milepost": "MP-141.2", "type": "Thermal FLIR", "resolution": "2560x1440", "fps": 58, "bitrate": "9.1 Mbps", "status": "warning", "latency_ms": 17, "night_vision": True, "active_detections": 3, "detection_label": "Wildlife Herd", "confidence": 93.1, "distance_m": 980},
    {"id": "CAM-19", "name": "North Terminal Interlock", "sector": "Sector D", "milepost": "MP-146.8", "type": "Optical 4K", "resolution": "3840x2160", "fps": 60, "bitrate": "13.0 Mbps", "status": "online", "latency_ms": 15, "night_vision": True, "active_detections": 0, "detection_label": "Track Clear", "confidence": 99.4, "distance_m": 0},
    {"id": "CAM-22", "name": "Bridge Pier Sensor Array", "sector": "Sector D", "milepost": "MP-147.9", "type": "Optical HD", "resolution": "1920x1080", "fps": 0, "bitrate": "0.0 Mbps", "status": "offline", "latency_ms": 0, "night_vision": False, "active_detections": 0, "detection_label": "Link Down", "confidence": 0.0, "distance_m": 0},
]

TRACK_SEGMENTS = [
    {"id": "SEG-A1", "name": "Central Yard – Oakridge", "range": "MP 100 – MP 110", "status": "clear", "speed_limit": 130, "active_trains": 2, "weather": "Clear • 14°C", "interlock": "GREEN"},
    {"id": "SEG-B1", "name": "Oakridge – Redwood Crossing", "range": "MP 110 – MP 120", "status": "critical", "speed_limit": 0, "active_trains": 1, "weather": "Light Mist • 12°C", "interlock": "RED HOLD"},
    {"id": "SEG-B2", "name": "Riverbend Viaduct Corridor", "range": "MP 120 – MP 130", "status": "clear", "speed_limit": 120, "active_trains": 1, "weather": "Clear • 11°C", "interlock": "GREEN"},
    {"id": "SEG-C1", "name": "Granite Ridge Pass", "range": "MP 130 – MP 138", "status": "critical", "speed_limit": 0, "active_trains": 1, "weather": "Gusty • 9°C", "interlock": "RED HOLD"},
    {"id": "SEG-D1", "name": "Meadow Valley Curve", "range": "MP 138 – MP 144", "status": "warning", "speed_limit": 40, "active_trains": 1, "weather": "Fog • 10°C", "interlock": "AMBER CAUTION"},
    {"id": "SEG-D2", "name": "North Terminal Approach", "range": "MP 144 – MP 148", "status": "clear", "speed_limit": 110, "active_trains": 2, "weather": "Clear • 11°C", "interlock": "GREEN"},
]

COLLISION_RISKS = [
    {"train_id": "EXP-408", "train_name": "Northern Express 408", "track": "Track 1 Northbound", "speed_kmh": 118, "obstacle": "Stalled Truck (CAM-04)", "distance_m": 420, "stopping_dist_m": 645, "ttc_sec": 14.2, "risk_score": 94, "status": "critical"},
    {"train_id": "FRT-219", "train_name": "Heavy Freight 219", "track": "Track 1 Southbound", "speed_kmh": 76, "obstacle": "Boulder Intrusion (CAM-11)", "distance_m": 690, "stopping_dist_m": 580, "ttc_sec": 24.6, "risk_score": 78, "status": "critical"},
    {"train_id": "EMU-112", "train_name": "Commuter EMU 112", "track": "Track 2 Northbound", "speed_kmh": 92, "obstacle": "Wildlife Herd (CAM-16)", "distance_m": 980, "stopping_dist_m": 395, "ttc_sec": 36.8, "risk_score": 49, "status": "warning"},
    {"train_id": "LOC-084", "train_name": "Metro Local 084", "track": "Track 2 Southbound", "speed_kmh": 84, "obstacle": "Perimeter Pedestrian (CAM-02)", "distance_m": 1240, "stopping_dist_m": 310, "ttc_sec": 52.0, "risk_score": 21, "status": "safe"},
]

DETECTION_HISTORY = [
    {"event_id": "DET-88419", "timestamp": "2026-12-02 19:18:42", "camera": "CAM-04", "sector": "MP-118.4", "class_name": "Vehicle (Truck)", "confidence": 98.4, "distance_m": 420, "risk": "Critical", "action": "Emergency Interlock Sent"},
    {"event_id": "DET-88418", "timestamp": "2026-12-02 19:14:15", "camera": "CAM-11", "sector": "MP-132.7", "class_name": "Rockslide / Boulder", "confidence": 95.8, "distance_m": 690, "risk": "Critical", "action": "Signal S-131 Held Red"},
    {"event_id": "DET-88417", "timestamp": "2026-12-02 19:09:03", "camera": "CAM-16", "sector": "MP-141.2", "class_name": "Livestock / Wildlife", "confidence": 93.1, "distance_m": 980, "risk": "Warning", "action": "Caution Speed 40 km/h"},
    {"event_id": "DET-88416", "timestamp": "2026-12-02 18:56:29", "camera": "CAM-02", "sector": "MP-106.9", "class_name": "Pedestrian", "confidence": 91.2, "distance_m": 1240, "risk": "Warning", "action": "Perimeter Horn Activated"},
    {"event_id": "DET-88415", "timestamp": "2026-12-02 18:41:11", "camera": "CAM-08", "sector": "MP-123.1", "class_name": "Fallen Tree / Debris", "confidence": 89.7, "distance_m": 1500, "risk": "Warning", "action": "Crew M-04 Dispatched"},
    {"event_id": "DET-88414", "timestamp": "2026-12-02 18:19:44", "camera": "CAM-06", "sector": "MP-120.5", "class_name": "Maintenance Crew", "confidence": 97.6, "distance_m": 820, "risk": "Low", "action": "Verified Permit Token"},
    {"event_id": "DET-88413", "timestamp": "2026-12-02 17:52:08", "camera": "CAM-01", "sector": "MP-102.0", "class_name": "Maintenance Crew", "confidence": 96.2, "distance_m": 310, "risk": "Low", "action": "Logged & Monitored"},
    {"event_id": "DET-88412", "timestamp": "2026-12-02 17:30:55", "camera": "CAM-19", "sector": "MP-146.8", "class_name": "Vehicle (Van)", "confidence": 94.5, "distance_m": 780, "risk": "Low", "action": "Cleared Crossing in 4s"},
    {"event_id": "DET-88411", "timestamp": "2026-12-02 17:04:19", "camera": "CAM-11", "sector": "MP-132.7", "class_name": "Rockslide / Boulder", "confidence": 88.9, "distance_m": 640, "risk": "Warning", "action": "False Alarm Dismissed"},
    {"event_id": "DET-88410", "timestamp": "2026-12-02 16:45:02", "camera": "CAM-04", "sector": "MP-118.4", "class_name": "Pedestrian", "confidence": 92.8, "distance_m": 390, "risk": "Warning", "action": "Barrier Warning Issued"},
]

USERS = [
    {"id": "USR-01", "name": "Arjun Mehta", "email": "a.mehta@railguard.ai", "role": "Control Room Chief", "shift": "Alpha Shift", "status": "Active", "mfa": True, "last_login": "Today, 18:00"},
    {"id": "USR-02", "name": "Elena Rostova", "email": "e.rostova@railguard.ai", "role": "AI Safety Engineer", "shift": "Alpha Shift", "status": "Active", "mfa": True, "last_login": "Today, 18:14"},
    {"id": "USR-03", "name": "Marcus Vance", "email": "m.vance@railguard.ai", "role": "Signal Operator", "shift": "Alpha Shift", "status": "Active", "mfa": True, "last_login": "Today, 17:55"},
    {"id": "USR-04", "name": "Priya Nair", "email": "p.nair@railguard.ai", "role": "Field Dispatcher", "shift": "Bravo Shift", "status": "On Standby", "mfa": True, "last_login": "Yesterday, 22:40"},
    {"id": "USR-05", "name": "Daniel Kim", "email": "d.kim@railguard.ai", "role": "Safety Auditor", "shift": "Compliance", "status": "Active", "mfa": False, "last_login": "Dec 01, 14:12"},
]

SYSTEM_NODES = [
    {"node": "EDGE-NODE-01 (Sector A)", "hardware": "NVIDIA Jetson AGX Orin 64GB", "gpu": 68, "cpu": 44, "ram": 58, "temp_c": 61, "fps": 60.0, "status": "online"},
    {"node": "EDGE-NODE-02 (Sector B)", "hardware": "NVIDIA Jetson AGX Orin 64GB", "gpu": 82, "cpu": 57, "ram": 69, "temp_c": 67, "fps": 59.1, "status": "online"},
    {"node": "EDGE-NODE-03 (Sector C)", "hardware": "NVIDIA Jetson AGX Orin 64GB", "gpu": 74, "cpu": 49, "ram": 63, "temp_c": 64, "fps": 55.4, "status": "warning"},
    {"node": "EDGE-NODE-04 (Sector D)", "hardware": "NVIDIA L40S Central Server", "gpu": 51, "cpu": 38, "ram": 52, "temp_c": 56, "fps": 58.3, "status": "online"},
]

AI_CLASSES = [
    {"name": "Person", "precision": 96.4, "recall": 95.8, "f1": 96.1, "enabled": True, "priority": "Critical"},
    {"name": "Vehicle", "precision": 98.1, "recall": 97.4, "f1": 97.7, "enabled": True, "priority": "Critical"},
    {"name": "Animal", "precision": 94.2, "recall": 92.6, "f1": 93.4, "enabled": True, "priority": "High"},
    {"name": "Tree", "precision": 92.8, "recall": 90.5, "f1": 91.6, "enabled": True, "priority": "High"},
    {"name": "Rock", "precision": 95.0, "recall": 93.9, "f1": 94.4, "enabled": True, "priority": "Critical"},
    {"name": "Trash", "precision": 89.5, "recall": 87.2, "f1": 88.3, "enabled": True, "priority": "Low"},
]

# Explicit DEMO dataset for AI Obstacle Detection Centre (used until live YOLO backend pushes real frames)
DEMO_DETECTION_RECORDS = [
    {"detection_id": "DET-9101", "track_id": "TRK-014", "object_type": "Vehicle", "confidence": 97.8, "track_position": "ON TRACK", "timestamp": "2026-12-02 20:14:22", "risk_level": "Critical", "bbox": [0.39, 0.41, 0.21, 0.28], "camera": "CAM-04"},
    {"detection_id": "DET-9100", "track_id": "TRK-019", "object_type": "Rock", "confidence": 95.2, "track_position": "ON TRACK", "timestamp": "2026-12-02 20:12:08", "risk_level": "Critical", "bbox": [0.46, 0.56, 0.10, 0.14], "camera": "CAM-11"},
    {"detection_id": "DET-9099", "track_id": "TRK-022", "object_type": "Person", "confidence": 92.4, "track_position": "NEAR TRACK", "timestamp": "2026-12-02 20:09:41", "risk_level": "Warning", "bbox": [0.24, 0.44, 0.08, 0.24], "camera": "CAM-02"},
    {"detection_id": "DET-9098", "track_id": "TRK-025", "object_type": "Animal", "confidence": 91.0, "track_position": "NEAR TRACK", "timestamp": "2026-12-02 20:05:19", "risk_level": "Warning", "bbox": [0.68, 0.49, 0.13, 0.18], "camera": "CAM-16"},
    {"detection_id": "DET-9097", "track_id": "TRK-031", "object_type": "Person", "confidence": 94.6, "track_position": "OUTSIDE TRACK", "timestamp": "2026-12-02 20:01:05", "risk_level": "Low", "bbox": [0.12, 0.47, 0.07, 0.21], "camera": "CAM-01"},
    {"detection_id": "DET-9096", "track_id": "TRK-033", "object_type": "Vehicle", "confidence": 96.3, "track_position": "OUTSIDE TRACK", "timestamp": "2026-12-02 19:57:49", "risk_level": "Low", "bbox": [0.80, 0.45, 0.15, 0.19], "camera": "CAM-04"},
    {"detection_id": "DET-9095", "track_id": "TRK-038", "object_type": "Tree", "confidence": 89.4, "track_position": "NEAR TRACK", "timestamp": "2026-12-02 19:52:13", "risk_level": "Warning", "bbox": [0.64, 0.34, 0.16, 0.30], "camera": "CAM-08"},
    {"detection_id": "DET-9094", "track_id": "TRK-040", "object_type": "Trash", "confidence": 82.7, "track_position": "OUTSIDE TRACK", "timestamp": "2026-12-02 19:46:30", "risk_level": "Low", "bbox": [0.18, 0.65, 0.08, 0.10], "camera": "CAM-06"},
    {"detection_id": "DET-9093", "track_id": "TRK-042", "object_type": "Animal", "confidence": 88.9, "track_position": "OUTSIDE TRACK", "timestamp": "2026-12-02 19:40:12", "risk_level": "Low", "bbox": [0.76, 0.58, 0.11, 0.15], "camera": "CAM-16"},
    {"detection_id": "DET-9092", "track_id": "TRK-045", "object_type": "Tree", "confidence": 93.1, "track_position": "ON TRACK", "timestamp": "2026-12-02 19:33:55", "risk_level": "Critical", "bbox": [0.35, 0.40, 0.25, 0.22], "camera": "CAM-08"},
    {"detection_id": "DET-9091", "track_id": "TRK-048", "object_type": "Trash", "confidence": 79.5, "track_position": "NEAR TRACK", "timestamp": "2026-12-02 19:28:18", "risk_level": "Warning", "bbox": [0.58, 0.62, 0.09, 0.10], "camera": "CAM-02"},
    {"detection_id": "DET-9090", "track_id": "TRK-051", "object_type": "Rock", "confidence": 90.8, "track_position": "OUTSIDE TRACK", "timestamp": "2026-12-02 19:21:04", "risk_level": "Low", "bbox": [0.14, 0.60, 0.10, 0.12], "camera": "CAM-11"},
]


def get_initial_state():
    """Return a deep copy of all sample datasets."""
    return deepcopy({
        "overview_stats": OVERVIEW_STATS,
        "detection_activity": DETECTION_ACTIVITY_DATA,
        "object_classification": OBJECT_CLASSIFICATION_DATA,
        "emergency_alerts": EMERGENCY_ALERTS,
        "cameras": CAMERAS,
        "track_segments": TRACK_SEGMENTS,
        "collision_risks": COLLISION_RISKS,
        "detection_history": DETECTION_HISTORY,
        "users": USERS,
        "system_nodes": SYSTEM_NODES,
        "ai_classes": AI_CLASSES,
        "demo_detections": DEMO_DETECTION_RECORDS,
    })


def classify_track_risk(track_position: str, object_type: str = "") -> str:
    """Classify risk using railway track position: outside track is never automatically critical."""
    pos = (track_position or "OUTSIDE TRACK").upper()
    if pos == "ON TRACK":
        return "Critical"
    if pos == "NEAR TRACK":
        return "Warning"
    return "Low"


def build_detection_centre_summary(records: list, is_demo: bool = True) -> dict:
    """Compute counts, track position totals, and chart series from detection records."""
    type_counts = {"Person": 0, "Vehicle": 0, "Animal": 0, "Tree": 0, "Rock": 0, "Trash": 0}
    pos_counts = {"ON TRACK": 0, "NEAR TRACK": 0, "OUTSIDE TRACK": 0}
    type_conf_sums = {k: [] for k in type_counts}

    for r in records:
        t = r.get("object_type", "Trash")
        if t in type_counts:
            type_counts[t] += 1
            type_conf_sums[t].append(float(r.get("confidence", 0)))
        pos = r.get("track_position", "OUTSIDE TRACK")
        if pos in pos_counts:
            pos_counts[pos] += 1

    all_confs = [float(r.get("confidence", 0)) for r in records]
    avg_conf = round(sum(all_confs) / len(all_confs), 1) if all_confs else 0.0
    avg_by_type = {
        k: (round(sum(vals) / len(vals), 1) if vals else 0.0)
        for k, vals in type_conf_sums.items()
    }

    return {
        "is_demo": is_demo,
        "totals": {
            "total": len(records),
            "Person": type_counts["Person"],
            "Vehicle": type_counts["Vehicle"],
            "Animal": type_counts["Animal"],
            "Tree": type_counts["Tree"],
            "Rock": type_counts["Rock"],
            "Trash": type_counts["Trash"],
        },
        "track_positions": pos_counts,
        "model_performance": {
            "model_name": "YOLOv8x-Rail",
            "model_status": "DEMO STANDBY" if is_demo else "ACTIVE",
            "average_confidence": avg_conf,
            "inference_time_ms": 17.1 if is_demo else 0.0,
            "processing_fps": 58.2 if is_demo else 0.0,
            "total_processed_frames": 18420 if is_demo else len(records),
        },
        "charts": {
            "object_distribution": type_counts,
            "object_confidence": avg_by_type,
            "track_split": {
                "on_track": pos_counts["ON TRACK"],
                "off_track": pos_counts["NEAR TRACK"] + pos_counts["OUTSIDE TRACK"],
            },
            "frequency": {
                "labels": ["19:20", "19:30", "19:40", "19:50", "20:00", "20:10"],
                "counts": [2, 1, 2, 2, 3, 2],
            },
        },
        "records": records,
    }


def build_dashboard_stats(state: dict) -> dict:
    """Build a structured Python dictionary of dashboard statistics from current state."""
    cameras = state["cameras"]
    alerts = state["emergency_alerts"]
    segments = state["track_segments"]
    nodes = state["system_nodes"]

    online_cameras = sum(1 for c in cameras if c["status"] != "offline")
    critical_alerts = sum(1 for a in alerts if a["severity"] == "critical" and a["status"] != "Resolved")
    warning_alerts = sum(1 for a in alerts if a["severity"] == "warning" and a["status"] != "Resolved")
    clear_segments = sum(1 for s in segments if s["status"] == "clear")
    avg_fps = round(sum(n["fps"] for n in nodes) / max(len(nodes), 1), 1)

    return {
        "summary": {
            "total_objects_detected": 14892,
            "critical_alerts": critical_alerts,
            "warning_alerts": warning_alerts,
            "active_cameras": online_cameras,
            "total_cameras": len(cameras),
            "safe_track_percentage": round((clear_segments / max(len(segments), 1)) * 100, 1),
            "average_detection_confidence": 96.4,
            "system_fps": avg_fps,
        },
        "kpi_cards": state["overview_stats"],
        "detection_activity": state["detection_activity"],
        "object_classification": state["object_classification"],
        "track_safety": {
            "clear_blocks": clear_segments,
            "total_blocks": len(segments),
            "segments": segments,
        },
    }
