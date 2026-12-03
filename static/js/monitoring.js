/* ==========================================================================
   RailGuard AI — Live Railway Monitoring Centre Controller
   HTML5 Video + Flask MJPEG Stream + WebSocket-Ready YOLO Overlay Engine
   ========================================================================== */

(function (RG) {
  "use strict";

  const MonitoringCentre = {
    state: {
      mode: "stopped", // stopped | streaming | paused
      selectedCam: null,
      ws: null,
      schemaPreviewOn: false,
      clockTimer: null,
    },

    // Schema preview boxes shown ONLY when operator clicks "Preview Overlay Schema"
    SCHEMA_PREVIEW_DETECTIONS: [
      {
        track_id: "TRK-104",
        class_name: "Vehicle",
        confidence: 94.6,
        bbox: [0.38, 0.42, 0.22, 0.28], // normalized [x, y, w, h]
        on_track: true,
        risk: "DANGER",
        timestamp: "SCHEMA PREVIEW",
      },
      {
        track_id: "TRK-109",
        class_name: "Person",
        confidence: 88.2,
        bbox: [0.71, 0.46, 0.09, 0.24],
        on_track: false,
        risk: "WARNING",
        timestamp: "SCHEMA PREVIEW",
      },
    ],

    init() {
      const stage = document.getElementById("monitoringStage");
      if (!stage) return;

      const firstCard = document.querySelector(".cam-selector-card.selected") || document.querySelector(".cam-selector-card");
      if (firstCard) this.selectCameraFromCard(firstCard, false);

      this.bindCameraCards();
      this.bindMonitoringControls();
      this.bindVideoControls();
      this.startTimestampClock();
      this.checkBackendStatus();
    },

    bindCameraCards() {
      document.querySelectorAll(".cam-selector-card").forEach((card) => {
        if (card.dataset.bound === "1") return;
        card.dataset.bound = "1";
        card.addEventListener("click", () => this.selectCameraFromCard(card, true));
      });
    },

    selectCameraFromCard(card, notify) {
      document.querySelectorAll(".cam-selector-card").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");

      const cam = {
        id: card.dataset.camId,
        slot: card.dataset.camSlot,
        name: card.dataset.camName,
        location: card.dataset.camLocation,
        streamUrl: card.dataset.camStream,
        protocol: card.dataset.camProtocol,
        resolution: card.dataset.camRes,
        status: card.dataset.camStatus,
      };
      this.state.selectedCam = cam;

      const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };

      document.getElementById("monCamIdLoc").innerHTML =
        `<i class="fa-solid fa-location-dot text-blue" style="margin-right:6px;"></i>${cam.id} • ${cam.name} (${cam.location})`;
      set("standbyTitle", `No Live Video Stream Connected (${cam.slot})`);
      document.getElementById("standbyDesc").innerHTML =
        `Placeholder ready for Flask OpenCV stream at <span class="mono text-blue">${cam.streamUrl}</span> and WebSocket detections at <span class="mono text-blue">/ws/detections</span>.`;
      set("monFps", `0.0 FPS • ${cam.resolution}`);
      set("connCamId", cam.id);
      set("connStreamUrl", cam.streamUrl);
      set("connProtocol", cam.protocol);
      set("connResolution", cam.resolution);

      if (this.state.mode === "streaming") {
        this.attachFlaskStream(cam.streamUrl);
      }

      if (notify) {
        RG.showToast?.(`Selected ${cam.slot} (${cam.id})`, "blue");
      }
    },

    bindMonitoringControls() {
      const bind = (id, handler) => {
        const el = document.getElementById(id);
        if (!el || el.dataset.bound === "1") return;
        el.dataset.bound = "1";
        el.addEventListener("click", handler);
      };

      bind("ctrlStartBtn", () => this.startMonitoring());
      bind("ctrlPauseBtn", () => this.pauseMonitoring());
      bind("ctrlResumeBtn", () => this.resumeMonitoring());
      bind("ctrlStopBtn", () => this.stopMonitoring());
      bind("ctrlReconnectBtn", () => this.reconnectCamera());
      bind("clearEventLogBtn", () => {
        const tbody = document.getElementById("monitoringEventLogBody");
        if (tbody) {
          tbody.innerHTML = '<tr><td colspan="6" class="text-muted" style="text-align:center;">Event log cleared. Waiting for incoming detections.</td></tr>';
        }
      });
    },

    bindVideoControls() {
      const bind = (id, handler) => {
        const el = document.getElementById(id);
        if (!el || el.dataset.bound === "1") return;
        el.dataset.bound = "1";
        el.addEventListener("click", handler);
      };

      bind("monPlayBtn", () => this.startMonitoring());
      bind("monPauseBtn", () => this.pauseMonitoring());
      bind("monReconnectBtn", () => this.reconnectCamera());
      bind("monFullscreenBtn", () => this.toggleFullscreen());

      bind("toggleOverlaySchemaBtn", () => {
        this.state.schemaPreviewOn = !this.state.schemaPreviewOn;
        const btn = document.getElementById("toggleOverlaySchemaBtn");
        btn?.classList.toggle("btn-primary", this.state.schemaPreviewOn);
        if (this.state.schemaPreviewOn) {
          this.renderDetections(this.SCHEMA_PREVIEW_DETECTIONS, true);
          RG.showToast?.("Showing YOLO bounding-box schema preview (not live detections)", "orange");
        } else {
          this.clearDetections();
          RG.showToast?.("Overlay schema preview hidden", "blue");
        }
      });
    },

    updateControlButtons() {
      const m = this.state.mode;
      const setDisabled = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.disabled = val;
      };
      setDisabled("ctrlStartBtn", m === "streaming");
      setDisabled("ctrlPauseBtn", m !== "streaming");
      setDisabled("ctrlResumeBtn", m !== "paused");
      setDisabled("ctrlStopBtn", m === "stopped");

      const badge = document.getElementById("monStatusBadge");
      const stage = document.getElementById("monitoringStage");
      if (!badge || !stage) return;

      stage.classList.remove("state-streaming");
      if (m === "streaming") {
        badge.innerHTML = '<span class="badge badge-green"><span class="pulse-dot"></span>MONITORING ACTIVE</span>';
        stage.classList.add("state-streaming");
      } else if (m === "paused") {
        badge.innerHTML = '<span class="badge badge-orange">PAUSED</span>';
      } else {
        badge.innerHTML = '<span class="badge badge-neutral">STOPPED • STANDBY</span>';
      }
    },

    attachFlaskStream(streamUrl) {
      const videoEl = document.getElementById("liveMonitorVideo");
      const imgEl = document.getElementById("liveMonitorStreamImg");
      const standby = document.getElementById("monitoringStandby");
      if (!imgEl || !standby) return;

      // Attempt to bind Flask MJPEG stream (/video_feed/<id>) without fabricating fake video on error
      imgEl.onload = () => {
        imgEl.hidden = false;
        standby.hidden = true;
      };
      imgEl.onerror = () => {
        imgEl.hidden = true;
        standby.hidden = false;
      };
      imgEl.src = `${streamUrl}?t=${Date.now()}`;

      if (videoEl && videoEl.src) {
        videoEl.play().catch(() => {});
      }
    },

    startMonitoring() {
      this.state.mode = "streaming";
      this.updateControlButtons();
      if (this.state.selectedCam) {
        this.attachFlaskStream(this.state.selectedCam.streamUrl);
      }
      this.connectWebSocket();
      RG.showToast?.("Monitoring started — listening for Flask stream & WebSocket frames", "green");
    },

    pauseMonitoring() {
      this.state.mode = "paused";
      this.updateControlButtons();
      const videoEl = document.getElementById("liveMonitorVideo");
      videoEl?.pause();
      RG.showToast?.("Monitoring paused", "orange");
    },

    resumeMonitoring() {
      this.state.mode = "streaming";
      this.updateControlButtons();
      const videoEl = document.getElementById("liveMonitorVideo");
      if (videoEl && videoEl.src) videoEl.play().catch(() => {});
      RG.showToast?.("Monitoring resumed", "green");
    },

    stopMonitoring() {
      this.state.mode = "stopped";
      this.updateControlButtons();
      const imgEl = document.getElementById("liveMonitorStreamImg");
      const standby = document.getElementById("monitoringStandby");
      if (imgEl) {
        imgEl.removeAttribute("src");
        imgEl.hidden = true;
      }
      if (standby) standby.hidden = false;
      this.disconnectWebSocket();
      if (!this.state.schemaPreviewOn) this.clearDetections();
      RG.showToast?.("Monitoring stopped", "blue");
    },

    reconnectCamera() {
      const cam = this.state.selectedCam;
      if (!cam) return;
      RG.showToast?.(`Reconnecting ${cam.slot} (${cam.streamUrl})...`, "blue");
      if (this.state.mode !== "streaming") {
        this.startMonitoring();
      } else {
        this.attachFlaskStream(cam.streamUrl);
        this.connectWebSocket();
      }
    },

    toggleFullscreen() {
      const stage = document.getElementById("monitoringStage");
      if (!stage) return;
      if (!document.fullscreenElement) {
        stage.requestFullscreen?.().catch(() => RG.showToast?.("Fullscreen blocked by browser", "orange"));
      } else {
        document.exitFullscreen?.();
      }
    },

    startTimestampClock() {
      const tsEl = document.getElementById("monTimestamp");
      const tick = () => {
        if (tsEl) {
          tsEl.innerHTML = `<i class="fa-regular fa-clock" style="margin-right:5px;"></i>${new Date().toISOString().replace("T", " ").slice(0, 19)} UTC`;
        }
      };
      tick();
      if (!this.state.clockTimer) {
        this.state.clockTimer = setInterval(tick, 1000);
      }
    },

    async checkBackendStatus() {
      try {
        const res = await fetch("/api/monitoring/status");
        if (!res.ok) return;
        const data = await res.json();
        const wsBadge = document.getElementById("wsStatusBadge");
        if (wsBadge && !data.stream_connected) {
          wsBadge.innerHTML = '<span class="pulse-dot dot-orange"></span>WS: BACKEND UNLINKED';
        }
      } catch {
        // Silent fallback
      }
    },

    /* ----------------------------------------------------------------------
       WebSocket-Ready Telemetry Client (Expects YOLO Frame JSON Payloads)
       Payload shape:
       {
         camera_id: "CAM-01",
         fps: 58.4,
         timestamp: "2026-12-02 20:15:01",
         detections: [
           { track_id: "ID-12", class_name: "Person", confidence: 92.4, bbox: [x,y,w,h], on_track: true, risk: "DANGER" }
         ]
       }
       ---------------------------------------------------------------------- */
    connectWebSocket() {
      const wsBadge = document.getElementById("wsStatusBadge");
      const proto = window.location.protocol === "https:" ? "wss" : "ws";
      const wsUrl = `${proto}://${window.location.host}/ws/detections`;
      if (this.state.ws && this.state.ws.readyState <= 1) return;

      try {
        const socket = new WebSocket(wsUrl);
        this.state.ws = socket;

        socket.onopen = () => {
          if (wsBadge) wsBadge.innerHTML = '<span class="pulse-dot dot-green"></span>WS: CONNECTED';
        };
        socket.onmessage = (event) => {
          if (this.state.mode !== "streaming") return;
          try {
            const payload = JSON.parse(event.data);
            this.handleDetectionFrame(payload);
          } catch {
            // Ignore malformed telemetry packet
          }
        };
        socket.onerror = () => {
          if (wsBadge) wsBadge.innerHTML = '<span class="pulse-dot dot-orange"></span>WS: AWAITING SERVER';
        };
        socket.onclose = () => {
          this.state.ws = null;
          if (wsBadge) wsBadge.innerHTML = '<span class="pulse-dot dot-orange"></span>WS: STANDBY';
        };
      } catch {
        if (wsBadge) wsBadge.innerHTML = '<span class="pulse-dot dot-orange"></span>WS: STANDBY';
      }
    },

    disconnectWebSocket() {
      if (this.state.ws) {
        this.state.ws.close();
        this.state.ws = null;
      }
    },

    handleDetectionFrame(payload) {
      if (!payload) return;
      if (typeof payload.fps === "number" && this.state.selectedCam) {
        const fpsEl = document.getElementById("monFps");
        if (fpsEl) fpsEl.textContent = `${payload.fps.toFixed(1)} FPS • ${this.state.selectedCam.resolution}`;
      }
      const detections = Array.isArray(payload.detections) ? payload.detections : [];
      this.renderDetections(detections, false);
      detections.forEach((d) => this.appendEventLog(d, payload.timestamp));
    },

    clearDetections() {
      const layer = document.getElementById("yoloOverlayLayer");
      if (layer) layer.innerHTML = "";
      this.updateTelemetryPanels([]);
    },

    renderDetections(detections, isSchemaPreview) {
      const layer = document.getElementById("yoloOverlayLayer");
      if (!layer) return;
      layer.innerHTML = "";

      detections.forEach((det) => {
        const [x, y, w, h] = det.bbox || [0.35, 0.35, 0.2, 0.25];
        const box = document.createElement("div");
        const risk = String(det.risk || "SAFE").toUpperCase();
        box.className = `yolo-bbox ${risk === "DANGER" ? "risk-danger" : (risk === "WARNING" ? "risk-warning" : "")}`;
        box.style.left = `${x * 100}%`;
        box.style.top = `${y * 100}%`;
        box.style.width = `${w * 100}%`;
        box.style.height = `${h * 100}%`;

        const tag = document.createElement("span");
        tag.className = "yolo-bbox-tag mono";
        const conf = Number(det.confidence || 0).toFixed(1);
        tag.textContent = `#${det.track_id || "—"} ${det.class_name} ${conf}% • ${det.timestamp || ""}${isSchemaPreview ? " [SCHEMA]" : ""}`;
        box.appendChild(tag);
        layer.appendChild(box);
      });

      this.updateTelemetryPanels(detections);
    },

    updateTelemetryPanels(detections) {
      const counts = { person: 0, vehicle: 0, animal: 0, other: 0, onTrack: 0, offTrack: 0 };
      let confSum = 0;

      detections.forEach((d) => {
        const cls = String(d.class_name || "").toLowerCase();
        if (cls.includes("person") || cls.includes("pedestrian")) counts.person += 1;
        else if (cls.includes("vehicle") || cls.includes("car") || cls.includes("truck")) counts.vehicle += 1;
        else if (cls.includes("animal") || cls.includes("livestock") || cls.includes("wildlife")) counts.animal += 1;
        else counts.other += 1;

        if (d.on_track) counts.onTrack += 1;
        else counts.offTrack += 1;

        confSum += Number(d.confidence || 0);
      });

      const total = detections.length;
      const avgConf = total ? (confSum / total).toFixed(1) : "0.0";

      const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
      };

      set("detTotalCount", total);
      set("detPersonCount", counts.person);
      set("detVehicleCount", counts.vehicle);
      set("detAnimalCount", counts.animal);
      set("detOtherCount", counts.other);
      set("detAvgConf", `${avgConf}%`);
      set("onTrackCount", counts.onTrack);
      set("offTrackCount", counts.offTrack);

      // Railway Track Safety Evaluation
      const banner = document.getElementById("trackSafetyBanner");
      const stateEl = document.getElementById("trackSafetyState");
      const badgeEl = document.getElementById("trackSafetyBadge");
      const latestEl = document.getElementById("latestDetectionInfo");

      if (counts.onTrack > 0) {
        banner.className = "track-safety-pill status-danger";
        stateEl.textContent = "DANGER";
        badgeEl.className = "badge badge-red mono";
        badgeEl.textContent = "OBSTRUCTION";
      } else if (counts.offTrack > 0) {
        banner.className = "track-safety-pill status-warning";
        stateEl.textContent = "WARNING";
        badgeEl.className = "badge badge-orange mono";
        badgeEl.textContent = "PERIMETER";
      } else {
        banner.className = "track-safety-pill";
        stateEl.textContent = "SAFE";
        badgeEl.className = "badge badge-green mono";
        badgeEl.textContent = "CLEAR";
      }

      if (latestEl) {
        if (!total) {
          latestEl.textContent = "Awaiting live YOLO detection frame from backend stream.";
        } else {
          const top = detections[0];
          latestEl.textContent = `#${top.track_id || "—"} ${top.class_name} (${Number(top.confidence).toFixed(1)}%) • ${top.on_track ? "On-Track" : "Off-Track"}`;
        }
      }
    },

    appendEventLog(det, ts) {
      const tbody = document.getElementById("monitoringEventLogBody");
      if (!tbody) return;
      const risk = String(det.risk || "SAFE").toUpperCase();
      const badgeCls = risk === "DANGER" ? "badge-red" : (risk === "WARNING" ? "badge-orange" : "badge-green");
      const row = document.createElement("tr");
      row.innerHTML = `
        <td class="mono">${ts || new Date().toISOString().replace("T", " ").slice(0, 19)}</td>
        <td style="font-weight:600;color:var(--text-primary);">${det.class_name} (#${det.track_id || "—"})</td>
        <td class="mono">${Number(det.confidence || 0).toFixed(1)}%</td>
        <td>${det.on_track ? "On-Track ROI" : "Off-Track Perimeter"}</td>
        <td><span class="badge ${badgeCls}">${risk}</span></td>
        <td><span class="badge badge-blue mono">Live WS</span></td>`;
      tbody.prepend(row);
      while (tbody.children.length > 25) tbody.lastElementChild?.remove();
    },
  };

  // Expose globally for future Phase 2 Flask/WebSocket testing
  RG.MonitoringCentre = MonitoringCentre;

  document.addEventListener("DOMContentLoaded", () => {
    MonitoringCentre.init();
  });
})(window.RailGuard);
