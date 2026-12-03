/* ==========================================================================
   RailGuard AI — Modular Control-Room Interactive System
   ========================================================================== */

window.RailGuard = window.RailGuard || {};

(function (RG) {
  "use strict";

  if (RG.__initialized) return;
  RG.__initialized = true;

  /* ------------------------------------------------------------------------
     1. Isolated Demo Fallback Data (Used ONLY when Flask API is unreachable)
     ------------------------------------------------------------------------ */
  const DEMO_FALLBACK_DATA = Object.freeze({
    stats: {
      summary: {
        total_objects_detected: 14892,
        critical_alerts: 3,
        warning_alerts: 2,
        active_cameras: 22,
        total_cameras: 24,
        safe_track_percentage: 88.5,
        average_detection_confidence: 96.4,
        system_fps: 58.2,
      },
      kpi_cards: [
        { id: "total_objects", value: "14,892" },
        { id: "critical_alerts", value: "3" },
        { id: "active_cameras", value: "22 / 24" },
        { id: "safe_track_status", value: "88.5%" },
        { id: "avg_confidence", value: "96.4%" },
        { id: "system_fps", value: "58.2" },
      ],
    },
    system: {
      fps: 58.2,
      cpu_percent: 47.0,
      ram_percent: 60.5,
      model_name: "YOLOv8x-Rail-v4.2",
      model_status: "Offline Demo",
      cameras_online: 9,
      cameras_total: 10,
    },
    alerts: [
      { id: "ALT-9042", severity: "critical", status: "Active", title: "Stalled Heavy Vehicle on Level Crossing", sector: "Sector B • MP-118.4", camera_id: "CAM-04", timestamp: "19:18:42", train_id: "EXP-408", recommended_action: "Trigger Emergency Brake Interlock" },
      { id: "ALT-9041", severity: "critical", status: "Active", title: "Boulder Intrusion on Right-of-Way Track 1", sector: "Sector C • MP-132.7", camera_id: "CAM-11", timestamp: "19:14:15", train_id: "FRT-219", recommended_action: "Hold Signal S-131 Red" },
    ],
    detections: [
      { event_id: "DET-88419", timestamp: "2026-12-02 19:18:42", camera: "CAM-04", sector: "MP-118.4", class_name: "Vehicle (Truck)", confidence: 98.4, distance_m: 420, risk: "Critical" },
      { event_id: "DET-88418", timestamp: "2026-12-02 19:14:15", camera: "CAM-11", sector: "MP-132.7", class_name: "Rockslide / Boulder", confidence: 95.8, distance_m: 690, risk: "Critical" },
    ],
  });

  /* ------------------------------------------------------------------------
     2. Utilities, Deduplicated Event Binding & Fetch API Client
     ------------------------------------------------------------------------ */
  function bindOnce(el, eventName, handler, key = "bound") {
    if (!el) return;
    const attr = `rg_${key}_${eventName}`;
    if (el.dataset[attr] === "1") return;
    el.dataset[attr] = "1";
    el.addEventListener(eventName, handler);
  }

  function parseJsonPayload(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    try {
      return JSON.parse(el.textContent);
    } catch {
      return null;
    }
  }

  const ApiClient = {
    async fetchJson(url, fallback = null, options = {}) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        return { data: json, fromFallback: false, error: null };
      } catch (err) {
        return { data: fallback, fromFallback: true, error: err.message || "Network error" };
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };

  /* ------------------------------------------------------------------------
     3. Toast & Modal UI Helpers
     ------------------------------------------------------------------------ */
  RG.showToast = function (message, tone = "blue") {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = `toast tone-${tone}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(6px)";
      el.style.transition = "all 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 3200);
  };

  RG.openModal = function (title, bodyHtml, footerHtml) {
    const overlay = document.getElementById("globalModal");
    const titleEl = document.getElementById("globalModalTitle");
    const bodyEl = document.getElementById("globalModalBody");
    const footerEl = document.getElementById("globalModalFooter");
    if (!overlay) return;
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    footerEl.innerHTML = footerHtml || '<button type="button" class="btn btn-ghost" onclick="RailGuard.closeModal()">Close</button>';
    overlay.hidden = false;
  };

  RG.closeModal = function () {
    const overlay = document.getElementById("globalModal");
    if (overlay) overlay.hidden = true;
  };

  RG.inspectAlert = function (id, title, action, sector, trainId) {
    const html = `
      <div class="stack-md">
        <div class="kv-grid">
          <div class="kv-box"><div class="kv-label">Incident ID</div><div class="kv-val mono">${id}</div></div>
          <div class="kv-box"><div class="kv-label">Corridor Sector</div><div class="kv-val">${sector}</div></div>
          <div class="kv-box"><div class="kv-label">Approaching Consist</div><div class="kv-val mono text-orange">${trainId}</div></div>
          <div class="kv-box"><div class="kv-label">Telemetry Source</div><div class="kv-val mono text-blue">Flask API</div></div>
        </div>
        <div class="kv-box"><div class="kv-label">Hazard Description</div><div style="font-weight:600;margin-top:4px;">${title}</div></div>
        <div class="kv-box"><div class="kv-label">Recommended Safety Protocol</div><div class="text-green" style="font-weight:600;margin-top:4px;">${action}</div></div>
      </div>`;
    const footer = `
      <button type="button" class="btn btn-ghost" onclick="RailGuard.closeModal()">Close</button>
      <button type="button" class="btn btn-warning-outline" onclick="RailGuard.acknowledgeAlertById('${id}')">Acknowledge Alert</button>`;
    RG.openModal(`Incident Inspection • ${id}`, html, footer);
  };

  /* ------------------------------------------------------------------------
     4. Sidebar, Clock & Global Shell Module
     ------------------------------------------------------------------------ */
  const SidebarModule = {
    init() {
      const shell = document.getElementById("appShell");
      const collapseBtn = document.getElementById("sidebarCollapseBtn");
      const mobileBtn = document.getElementById("mobileMenuBtn");
      const backdrop = document.getElementById("sidebarBackdrop");

      if (localStorage.getItem("railguard_sidebar_collapsed") === "1") {
        shell?.classList.add("sidebar-collapsed");
      }

      bindOnce(collapseBtn, "click", () => {
        shell?.classList.toggle("sidebar-collapsed");
        localStorage.setItem("railguard_sidebar_collapsed", shell?.classList.contains("sidebar-collapsed") ? "1" : "0");
      });

      bindOnce(mobileBtn, "click", () => shell?.classList.add("mobile-sidebar-open"));
      bindOnce(backdrop, "click", () => shell?.classList.remove("mobile-sidebar-open"));

      // Ensure active link highlighting matches current path if template left active_nav blank
      const currentPath = window.location.pathname;
      document.querySelectorAll(".sidebar-nav .nav-link").forEach((link) => {
        if (!document.querySelector(".sidebar-nav .nav-link.active") && link.getAttribute("href") === currentPath) {
          link.classList.add("active");
        }
      });

      // Live control-room clock
      const clockEl = document.getElementById("controlRoomClock");
      const updateClock = () => {
        if (clockEl) clockEl.textContent = `${new Date().toTimeString().slice(0, 8)} LOC`;
      };
      updateClock();
      if (!RG.__clockTimer) RG.__clockTimer = setInterval(updateClock, 1000);

      // Modal & Escape key handlers
      bindOnce(document.getElementById("globalModalClose"), "click", RG.closeModal);
      bindOnce(document.getElementById("globalModal"), "click", (e) => {
        if (e.target.id === "globalModal") RG.closeModal();
      });
      bindOnce(document, "keydown", (e) => {
        if (e.key === "Escape") {
          RG.closeModal();
          shell?.classList.remove("mobile-sidebar-open");
          const notifDrop = document.getElementById("notificationDropdown");
          if (notifDrop) notifDrop.hidden = true;
        }
      }, "shell_esc");

      bindOnce(document.getElementById("adminProfileBtn"), "click", () => {
        RG.openModal(
          "Operator Session • Arjun Mehta",
          `<div class="stack-md">
             <div class="kv-grid">
               <div class="kv-box"><div class="kv-label">Role</div><div class="kv-val text-blue">Control Room Chief</div></div>
               <div class="kv-box"><div class="kv-label">Shift Window</div><div class="kv-val mono">Alpha Shift (18:00–06:00)</div></div>
               <div class="kv-box"><div class="kv-label">2FA Hardware Key</div><div class="kv-val text-green">Verified</div></div>
               <div class="kv-box"><div class="kv-label">Assigned Corridor</div><div class="kv-val mono">Corridor A-04</div></div>
             </div>
           </div>`,
          `<a href="/users" class="btn btn-ghost">Manage Operators</a>
           <button type="button" class="btn btn-primary" onclick="RailGuard.closeModal()">Done</button>`
        );
      });

      bindOnce(document.getElementById("emergencyBroadcastBtn"), "click", () => {
        RG.openModal(
          "Emergency Broadcast & Interlock Drill",
          `<p class="text-secondary" style="margin-top:0;">Simulates a corridor-wide signal hold broadcast to all PTC-equipped consists on <strong>Corridor A-04</strong>.</p>
           <div class="kv-box"><div class="kv-label">Target Scope</div><div class="kv-val">All Active Blocks (MP-100 to MP-148)</div></div>`,
          `<button type="button" class="btn btn-ghost" onclick="RailGuard.closeModal()">Cancel</button>
           <button type="button" class="btn btn-danger" onclick="RailGuard.showToast('E-Stop Drill Broadcast Executed', 'red'); RailGuard.closeModal();">Confirm Drill Broadcast</button>`
        );
      });
    },
  };

  /* ------------------------------------------------------------------------
     5. Dashboard Statistics & System Monitoring (5-Second Auto-Refresh)
     ------------------------------------------------------------------------ */
  const StatsModule = {
    animateCounter(el, targetText) {
      if (!el || el.dataset.animating === "1") return;
      const match = String(targetText).match(/^([\d,]+(?:\.\d+)?)(.*)$/);
      if (!match) {
        el.textContent = targetText;
        return;
      }
      const rawNum = Number(match[1].replace(/,/g, ""));
      const suffix = match[2] || "";
      const hasComma = match[1].includes(",");
      const decimals = (match[1].split(".")[1] || "").length;
      const prevNum = Number((el.dataset.lastVal ?? "0"));
      if (prevNum === rawNum && el.dataset.hasAnimated === "1") {
        el.textContent = targetText;
        return;
      }

      el.dataset.animating = "1";
      const startNum = el.dataset.hasAnimated === "1" ? prevNum : 0;
      const startTime = performance.now();
      const duration = 550;

      function frame(now) {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = startNum + (rawNum - startNum) * eased;
        const formatted = decimals > 0
          ? current.toFixed(decimals)
          : (hasComma ? Math.round(current).toLocaleString("en-US") : String(Math.round(current)));
        el.textContent = `${formatted}${suffix}`;
        if (progress < 1) {
          requestAnimationFrame(frame);
        } else {
          el.textContent = targetText;
          el.dataset.lastVal = String(rawNum);
          el.dataset.hasAnimated = "1";
          el.dataset.animating = "0";
        }
      }
      requestAnimationFrame(frame);
    },

    applyKpiCards(cards) {
      if (!Array.isArray(cards)) return;
      cards.forEach((card) => {
        const valEl = document.querySelector(`[data-stat-id="${card.id}"] .stat-value`);
        if (valEl) this.animateCounter(valEl, card.value);
      });
    },

    applySystemTelemetry(sys, fromFallback) {
      if (!sys) return;
      const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      set("sysFpsVal", `${sys.fps} FPS`);
      set("sysCpuVal", `${sys.cpu_percent}%`);
      set("sysRamVal", `${sys.ram_percent}%`);
      set("sysModelStatus", sys.model_status);
      set("sysCamSummary", `${sys.cameras_online} / ${sys.cameras_total} Online`);

      const syncEl = document.getElementById("apiSyncIndicator");
      if (syncEl) {
        syncEl.textContent = fromFallback ? "DEMO FALLBACK" : "API SYNCED";
        syncEl.className = `badge mono ${fromFallback ? "badge-orange" : "badge-green"}`;
      }
    },

    async refresh() {
      const [statsRes, sysRes] = await Promise.all([
        ApiClient.fetchJson("/api/stats", { ok: false, data: DEMO_FALLBACK_DATA.stats }),
        ApiClient.fetchJson("/api/system", { ok: false, system: DEMO_FALLBACK_DATA.system }),
      ]);
      const kpiCards = statsRes.data?.data?.kpi_cards || DEMO_FALLBACK_DATA.stats.kpi_cards;
      this.applyKpiCards(kpiCards);

      const sysPayload = sysRes.data?.system || DEMO_FALLBACK_DATA.system;
      this.applySystemTelemetry(sysPayload, statsRes.fromFallback || sysRes.fromFallback);
    },

    init() {
      document.querySelectorAll("[data-stat-id] .stat-value").forEach((el) => {
        this.animateCounter(el, el.textContent.trim());
      });
      this.refresh();
      if (!RG.__statsTimer) {
        RG.__statsTimer = setInterval(() => this.refresh(), 5000);
      }
    },
  };

  /* ------------------------------------------------------------------------
     6. Notifications Module (Bell Popover, Unread Counter, Mark Read)
     ------------------------------------------------------------------------ */
  const NotificationsModule = {
    storageKey: "railguard_read_notifications",

    getReadIds() {
      try {
        return new Set(JSON.parse(localStorage.getItem(this.storageKey) || "[]"));
      } catch {
        return new Set();
      }
    },

    saveReadIds(set) {
      localStorage.setItem(this.storageKey, JSON.stringify(Array.from(set)));
    },

    async load() {
      const res = await ApiClient.fetchJson("/api/alerts", { alerts: DEMO_FALLBACK_DATA.alerts });
      const alerts = res.data?.alerts || DEMO_FALLBACK_DATA.alerts;
      const readIds = this.getReadIds();
      const unreadAlerts = alerts.filter((a) => a.status !== "Resolved" && !readIds.has(a.id));

      const countBadge = document.getElementById("topbarAlertCount");
      const sideBadge = document.getElementById("sidebarAlertBadge");
      if (countBadge) countBadge.textContent = String(unreadAlerts.length);
      if (sideBadge) sideBadge.textContent = String(unreadAlerts.length);

      const listEl = document.getElementById("notificationList");
      if (!listEl) return;

      if (!alerts.length) {
        listEl.innerHTML = '<div class="text-muted" style="padding:16px;text-align:center;font-size:12px;">No notifications in queue.</div>';
        return;
      }

      listEl.innerHTML = alerts.slice(0, 6).map((a) => {
        const isUnread = a.status !== "Resolved" && !readIds.has(a.id);
        const isCrit = a.severity === "critical";
        return `
          <div class="notification-item ${isUnread ? "unread" : ""} ${isCrit ? "is-critical" : ""}" data-notif-id="${a.id}">
            <div>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="pulse-dot ${isCrit ? "dot-red" : "dot-orange"}"></span>
                <strong style="font-size:12px;">${a.id}</strong>
                <span class="mono text-muted" style="font-size:10.5px;">${a.timestamp}</span>
              </div>
              <div style="font-size:12px;margin-top:3px;color:var(--text-primary);">${a.title}</div>
              <div class="text-muted" style="font-size:11px;">${a.sector} • ${a.camera_id}</div>
            </div>
            <span class="badge ${isUnread ? "badge-blue" : "badge-neutral"}">${isUnread ? "UNREAD" : "READ"}</span>
          </div>`;
      }).join("");

      listEl.querySelectorAll(".notification-item").forEach((item) => {
        bindOnce(item, "click", () => {
          const id = item.dataset.notifId;
          const ids = this.getReadIds();
          ids.add(id);
          this.saveReadIds(ids);
          this.load();
          RG.showToast(`Notification ${id} marked as read`, "blue");
        }, "notif_item");
      });
    },

    init() {
      const bellBtn = document.getElementById("notificationBellBtn");
      const dropdown = document.getElementById("notificationDropdown");
      const markAllBtn = document.getElementById("markAllReadBtn");

      bindOnce(bellBtn, "click", (e) => {
        e.stopPropagation();
        if (!dropdown) return;
        const willOpen = dropdown.hidden;
        dropdown.hidden = !willOpen;
        bellBtn.setAttribute("aria-expanded", String(willOpen));
        if (willOpen) this.load();
      });

      bindOnce(markAllBtn, "click", async () => {
        const res = await ApiClient.fetchJson("/api/alerts", { alerts: DEMO_FALLBACK_DATA.alerts });
        const ids = this.getReadIds();
        (res.data?.alerts || []).forEach((a) => ids.add(a.id));
        this.saveReadIds(ids);
        this.load();
        RG.showToast("All notifications marked as read", "green");
      });

      bindOnce(document, "click", (e) => {
        if (dropdown && !dropdown.hidden && !e.target.closest(".notification-wrap")) {
          dropdown.hidden = true;
          bellBtn?.setAttribute("aria-expanded", "false");
        }
      }, "notif_outside");

      this.load();
    },
  };

  /* ------------------------------------------------------------------------
     7. Global Search Module (Detections, Alerts & Navigation)
     ------------------------------------------------------------------------ */
  const SearchModule = {
    staticRoutes: [
      { title: "Live Railway Monitoring", tag: "VIEW", url: "/monitoring" },
      { title: "AI Obstacle Detection Centre", tag: "VIEW", url: "/detection" },
      { title: "Track Safety Schematic", tag: "VIEW", url: "/track-safety" },
      { title: "Collision Risk Prediction", tag: "VIEW", url: "/collision-risk" },
      { title: "Emergency Alerts Management", tag: "VIEW", url: "/alerts" },
      { title: "Braking Distance Simulation", tag: "VIEW", url: "/braking-simulation" },
      { title: "Analytics & Corridor Reports", tag: "VIEW", url: "/reports" },
      { title: "Camera Fleet Management", tag: "VIEW", url: "/cameras" },
      { title: "System Health Monitoring", tag: "VIEW", url: "/system-health" },
      { title: "Settings", tag: "VIEW", url: "/settings" },
    ],

    cache: null,

    async ensureIndex() {
      if (this.cache) return this.cache;
      const [detRes, alertRes] = await Promise.all([
        ApiClient.fetchJson("/api/detections", { detections: DEMO_FALLBACK_DATA.detections }),
        ApiClient.fetchJson("/api/alerts", { alerts: DEMO_FALLBACK_DATA.alerts }),
      ]);
      const detections = (detRes.data?.detections || []).map((d) => ({
        title: `${d.event_id} • ${d.class_name} (${d.camera} / ${d.sector})`,
        tag: d.risk.toUpperCase(),
        url: "/history",
      }));
      const alerts = (alertRes.data?.alerts || []).map((a) => ({
        title: `${a.id} • ${a.title} (${a.sector})`,
        tag: a.severity.toUpperCase(),
        url: "/alerts",
      }));
      this.cache = [...alerts, ...detections, ...this.staticRoutes];
      return this.cache;
    },

    filterDashboardTable(query) {
      const table = document.getElementById("recentDetectionsTable");
      if (!table) return;
      const q = query.trim().toLowerCase();
      table.querySelectorAll("tbody tr").forEach((tr) => {
        tr.style.display = !q || tr.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    },

    init() {
      const input = document.getElementById("globalSearchInput");
      const results = document.getElementById("globalSearchResults");
      if (!input || !results) return;

      bindOnce(input, "input", async (e) => {
        const q = e.target.value.trim().toLowerCase();
        this.filterDashboardTable(q);
        if (!q) {
          results.hidden = true;
          return;
        }
        const index = await this.ensureIndex();
        const matches = index.filter((item) => item.title.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q));
        results.innerHTML = matches.length
          ? matches.slice(0, 7).map((m) => `<a class="search-result-item" href="${m.url}"><span>${m.title}</span><span class="badge badge-blue mono">${m.tag}</span></a>`).join("")
          : '<div class="text-muted" style="padding:10px;font-size:12px;">No matching detections, alerts, or views.</div>';
        results.hidden = false;
      });

      bindOnce(document, "click", (e) => {
        if (!e.target.closest(".topbar-search-wrap")) results.hidden = true;
      }, "search_outside");

      bindOnce(document, "keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          input.focus();
        }
      }, "search_kbd");
    },
  };

  /* ------------------------------------------------------------------------
     8. Live Monitoring & Fullscreen Controls
     ------------------------------------------------------------------------ */
  const LiveMonitorModule = {
    toggleFullscreen(targetEl) {
      if (!targetEl) return;
      if (!document.fullscreenElement) {
        targetEl.requestFullscreen?.().catch(() => RG.showToast("Fullscreen unavailable in current browser frame", "orange"));
      } else {
        document.exitFullscreen?.();
      }
    },

    init() {
      const heroSelect = document.getElementById("heroCameraSelect");
      const heroViewport = document.getElementById("heroCctvViewport");
      const heroCard = document.getElementById("heroCctvCard");
      const heroThermalBtn = document.getElementById("heroThermalBtn");
      const heroRoiBtn = document.getElementById("heroRoiBtn");

      bindOnce(document.getElementById("heroFullscreenBtn"), "click", () => this.toggleFullscreen(heroCard));
      bindOnce(document.getElementById("heroHudFullscreenBtn"), "click", () => this.toggleFullscreen(heroCard));

      if (heroSelect && heroViewport) {
        bindOnce(heroSelect, "change", () => {
          const opt = heroSelect.selectedOptions[0];
          if (!opt) return;
          const { name, milepost, type, res, fps, latency, status, label, conf, dist } = opt.dataset;
          document.getElementById("heroHudTitle").innerHTML = `<i class="fa-solid fa-circle text-${status === "critical" ? "red" : (status === "warning" ? "orange" : "green")}" style="font-size:8px;margin-right:6px;"></i>${opt.value} • ${name} (${milepost})`;
          document.getElementById("heroHudSpec").textContent = `${type} • ${res} • AI Standby UI`;
          document.getElementById("heroHudTelemetry").textContent = `${fps} FPS • Latency ${latency}ms • Dist ${dist}m`;
          heroCard.className = `cctv-card cam-${status}`;
          const bbox = document.getElementById("heroBbox");
          bbox.className = `bbox-overlay ${status === "warning" ? "bbox-warning" : (status === "online" ? "bbox-safe" : "")}`;
          document.getElementById("heroBboxLabel").textContent = `${label} • ${conf}%`;
          document.getElementById("heroHudBadge").innerHTML = status === "critical"
            ? '<span class="badge badge-red"><span class="pulse-dot"></span>LIVE • OBSTRUCTION</span>'
            : (status === "warning"
              ? '<span class="badge badge-orange"><span class="pulse-dot"></span>LIVE • CAUTION</span>'
              : '<span class="badge badge-green"><span class="pulse-dot"></span>LIVE • CLEAR</span>');
          RG.showToast(`Primary feed switched to ${opt.value}`, "blue");
        });

        let heroThermal = false;
        bindOnce(heroThermalBtn, "click", () => {
          heroThermal = !heroThermal;
          heroViewport.classList.toggle("thermal-mode", heroThermal);
          heroThermalBtn.classList.toggle("btn-warning-outline", heroThermal);
        });

        let heroRoi = true;
        bindOnce(heroRoiBtn, "click", () => {
          heroRoi = !heroRoi;
          heroViewport.querySelectorAll(".roi-polygon").forEach((p) => { p.style.display = heroRoi ? "block" : "none"; });
          heroRoiBtn.classList.toggle("btn-primary", heroRoi);
        });
      }

      // Multi-view page (/monitoring)
      const grid = document.getElementById("cctvGrid");
      if (grid) {
        document.querySelectorAll("#cctvLayoutSwitch .seg-btn").forEach((btn) => {
          bindOnce(btn, "click", () => {
            document.querySelectorAll("#cctvLayoutSwitch .seg-btn").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            grid.classList.remove("layout-1", "layout-3");
            if (btn.dataset.layout !== "layout-2") grid.classList.add(btn.dataset.layout);
          });
        });

        let thermalOn = false;
        const thermalBtn = document.getElementById("toggleThermalBtn");
        bindOnce(thermalBtn, "click", () => {
          thermalOn = !thermalOn;
          document.querySelectorAll(".cctv-viewport").forEach((vp) => vp.classList.toggle("thermal-mode", thermalOn));
          thermalBtn.textContent = `Thermal Filter: ${thermalOn ? "ON" : "OFF"}`;
          thermalBtn.classList.toggle("btn-warning-outline", thermalOn);
        });

        let roiOn = true;
        const roiBtn = document.getElementById("toggleRoiBtn");
        bindOnce(roiBtn, "click", () => {
          roiOn = !roiOn;
          document.querySelectorAll(".roi-polygon").forEach((p) => { p.style.display = roiOn ? "block" : "none"; });
          roiBtn.textContent = `ROI Overlay: ${roiOn ? "ON" : "OFF"}`;
        });
      }
    },
  };

  /* ------------------------------------------------------------------------
     9. Alert Management Module (Filter, Timestamp Sort, Acknowledge, Update)
     ------------------------------------------------------------------------ */
  const AlertsModule = {
    init() {
      const filterBtns = document.querySelectorAll("#alertFilterGroup .seg-btn");
      filterBtns.forEach((btn) => {
        bindOnce(btn, "click", () => {
          filterBtns.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const f = btn.dataset.filter;
          document.querySelectorAll("#alertsTable tbody tr").forEach((tr) => {
            tr.style.display = (f === "all" || tr.dataset.severity === f) ? "" : "none";
          });
        });
      });

      const sortBtn = document.getElementById("alertSortBtn");
      bindOnce(sortBtn, "click", () => {
        const tbody = document.querySelector("#alertsTable tbody");
        if (!tbody) return;
        const order = sortBtn.dataset.order === "desc" ? "asc" : "desc";
        sortBtn.dataset.order = order;
        sortBtn.innerHTML = `<i class="fa-solid fa-arrow-${order === "desc" ? "down-wide-short" : "up-short-wide"}"></i> Sort: ${order === "desc" ? "Newest" : "Oldest"}`;
        const rows = Array.from(tbody.querySelectorAll("tr"));
        rows.sort((a, b) => {
          const ta = a.querySelector("td")?.textContent.match(/\d{2}:\d{2}:\d{2}/)?.[0] || "";
          const tb = b.querySelector("td")?.textContent.match(/\d{2}:\d{2}:\d{2}/)?.[0] || "";
          return order === "asc" ? ta.localeCompare(tb) : tb.localeCompare(ta);
        });
        rows.forEach((r) => tbody.appendChild(r));
      });
    },
  };

  RG.updateAlertStatus = async function (alertId, newStatus, btn) {
    const res = await ApiClient.fetchJson(`/api/alerts/${alertId}/status`, null, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.fromFallback || !res.data?.ok) {
      RG.showToast(res.error || "Failed to update alert status", "red");
      return;
    }
    const row = btn?.closest("tr");
    if (row) {
      const badge = row.querySelector(".alert-status-badge");
      if (badge) badge.textContent = newStatus;
      if (newStatus === "Resolved") row.dataset.severity = "resolved";
    }
    NotificationsModule.load();
    RG.showToast(`${alertId} marked as ${newStatus}`, newStatus === "Resolved" ? "green" : "orange");
  };

  RG.acknowledgeAlertById = async function (alertId) {
    await RG.updateAlertStatus(alertId, "Acknowledged", null);
    RG.closeModal();
  };

  /* ------------------------------------------------------------------------
     10. Chart.js Analytics Module
     ------------------------------------------------------------------------ */
  const ChartsModule = {
    initDefaults() {
      if (typeof Chart === "undefined") return;
      Chart.defaults.color = "#CBD5E1";
      Chart.defaults.borderColor = "rgba(255, 255, 255, 0.08)";
      Chart.defaults.font.family = '"Inter", -apple-system, BlinkMacSystemFont, sans-serif';
      Chart.defaults.font.size = 11.5;
      Chart.defaults.plugins.legend.labels.usePointStyle = true;
      Chart.defaults.plugins.legend.labels.boxWidth = 8;
      Chart.defaults.plugins.tooltip.backgroundColor = "#111820";
      Chart.defaults.plugins.tooltip.borderColor = "rgba(255, 255, 255, 0.16)";
      Chart.defaults.plugins.tooltip.borderWidth = 1;
      Chart.defaults.plugins.tooltip.padding = 10;
    },

    initOverviewCharts() {
      if (typeof Chart === "undefined") return;
      const payload = parseJsonPayload("overviewDataPayload");
      if (payload) {
        const actCanvas = document.getElementById("detectionActivityChart");
        if (actCanvas && !actCanvas.dataset.chartInit) {
          actCanvas.dataset.chartInit = "1";
          const makeDs = (r) => payload.activity[r] || payload.activity["1H"];
          const init = makeDs("1H");
          const actChart = new Chart(actCanvas, {
            type: "line",
            data: {
              labels: init.labels,
              datasets: [
                { label: "Total Detections", data: init.detections, borderColor: "#3182F6", backgroundColor: "rgba(49, 130, 246, 0.14)", fill: true, tension: 0.35, pointRadius: 3 },
                { label: "Critical Alerts", data: init.critical, borderColor: "#EF4444", backgroundColor: "rgba(239, 68, 68, 0.14)", fill: true, tension: 0.35, pointRadius: 3 },
              ],
            },
            options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false }, scales: { y: { beginAtZero: true }, x: { grid: { display: false } } } },
          });

          document.querySelectorAll("#activityRangeSwitch .seg-btn").forEach((btn) => {
            bindOnce(btn, "click", () => {
              document.querySelectorAll("#activityRangeSwitch .seg-btn").forEach((b) => b.classList.remove("active"));
              btn.classList.add("active");
              const ds = makeDs(btn.dataset.range);
              actChart.data.labels = ds.labels;
              actChart.data.datasets[0].data = ds.detections;
              actChart.data.datasets[1].data = ds.critical;
              actChart.update();
            });
          });
        }

        const clsCanvas = document.getElementById("objectClassificationChart");
        if (clsCanvas && !clsCanvas.dataset.chartInit) {
          clsCanvas.dataset.chartInit = "1";
          new Chart(clsCanvas, {
            type: "doughnut",
            data: {
              labels: payload.classification.labels,
              datasets: [{ data: payload.classification.counts, backgroundColor: payload.classification.colors, borderColor: "#18212B", borderWidth: 2 }],
            },
            options: { responsive: true, maintainAspectRatio: false, cutout: "66%", plugins: { legend: { position: "bottom" } } },
          });
        }
      }

      const sevCanvas = document.getElementById("alertSeverityChart");
      if (sevCanvas && !sevCanvas.dataset.chartInit) {
        sevCanvas.dataset.chartInit = "1";
        new Chart(sevCanvas, {
          type: "bar",
          data: {
            labels: ["Critical", "Warning", "Normal / Resolved"],
            datasets: [{ label: "Alert Count (24h)", data: [3, 2, 14], backgroundColor: ["#EF4444", "#F59E0B", "#22C55E"], borderRadius: 6 }],
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
        });
      }

      const confCanvas = document.getElementById("confidenceTrendChart");
      if (confCanvas && !confCanvas.dataset.chartInit) {
        confCanvas.dataset.chartInit = "1";
        new Chart(confCanvas, {
          type: "line",
          data: {
            labels: ["14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
            datasets: [{ label: "Mean Confidence (%)", data: [95.1, 95.8, 96.0, 95.4, 96.2, 96.4], borderColor: "#22C55E", backgroundColor: "rgba(34, 197, 94, 0.14)", fill: true, tension: 0.35 }],
          },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 90, max: 100 } } },
        });
      }
    },

    initSectionCharts() {
      if (typeof Chart === "undefined") return;

      const aiCanvas = document.getElementById("aiConfidenceChart");
      if (aiCanvas && !aiCanvas.dataset.chartInit) {
        aiCanvas.dataset.chartInit = "1";
        new Chart(aiCanvas, {
          type: "bar",
          data: {
            labels: ["Vehicle", "Pedestrian", "Livestock", "Rockslide", "Fallen Tree", "Maint. Crew"],
            datasets: [
              { label: "Precision (%)", data: [98.1, 96.4, 94.2, 95.0, 92.8, 97.9], backgroundColor: "#3182F6", borderRadius: 5 },
              { label: "Recall (%)", data: [97.4, 95.8, 92.6, 93.9, 90.5, 97.1], backgroundColor: "#22C55E", borderRadius: 5 },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 85, max: 100 } } },
        });
      }

      const riskCanvas = document.getElementById("collisionRiskChart");
      if (riskCanvas && !riskCanvas.dataset.chartInit) {
        riskCanvas.dataset.chartInit = "1";
        new Chart(riskCanvas, {
          type: "line",
          data: {
            labels: ["Now", "+10s", "+20s", "+30s", "+40s", "+50s", "+60s"],
            datasets: [
              { label: "EXP-408 (Truck)", data: [94, 98, 100, 100, 100, 100, 100], borderColor: "#EF4444", tension: 0.3 },
              { label: "FRT-219 (Boulder)", data: [78, 84, 92, 97, 100, 100, 100], borderColor: "#F59E0B", tension: 0.3 },
              { label: "EMU-112 (Wildlife)", data: [49, 55, 61, 66, 70, 74, 78], borderColor: "#3182F6", tension: 0.3 },
              { label: "LOC-084 (Perimeter)", data: [21, 23, 24, 22, 19, 15, 12], borderColor: "#22C55E", tension: 0.3 },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } },
        });
      }

      const analyticsPayload = parseJsonPayload("analyticsDataPayload");
      if (analyticsPayload) {
        const sectorCanvas = document.getElementById("analyticsSectorChart");
        if (sectorCanvas && !sectorCanvas.dataset.chartInit) {
          sectorCanvas.dataset.chartInit = "1";
          new Chart(sectorCanvas, {
            type: "bar",
            data: {
              labels: ["Sector A (Yard)", "Sector B (Crossing)", "Sector C (Ridge)", "Sector D (Valley)"],
              datasets: [
                { label: "Total Detections", data: [312, 540, 298, 418], backgroundColor: "#3182F6", borderRadius: 5 },
                { label: "Critical Escalations", data: [4, 14, 9, 6], backgroundColor: "#EF4444", borderRadius: 5 },
              ],
            },
            options: { responsive: true, maintainAspectRatio: false },
          });
        }

        const trendCanvas = document.getElementById("analyticsTrendChart");
        if (trendCanvas && !trendCanvas.dataset.chartInit) {
          trendCanvas.dataset.chartInit = "1";
          const wk = analyticsPayload.activity["7D"];
          new Chart(trendCanvas, {
            type: "line",
            data: {
              labels: wk.labels,
              datasets: [{ label: "7-Day Detections", data: wk.detections, borderColor: "#22C55E", backgroundColor: "rgba(34, 197, 94, 0.14)", fill: true, tension: 0.35 }],
            },
            options: { responsive: true, maintainAspectRatio: false },
          });
        }
      }

      const sysCanvas = document.getElementById("systemHealthChart");
      if (sysCanvas && !sysCanvas.dataset.chartInit) {
        sysCanvas.dataset.chartInit = "1";
        const chart = new Chart(sysCanvas, {
          type: "line",
          data: {
            labels: ["-25s", "-20s", "-15s", "-10s", "-5s", "Now"],
            datasets: [
              { label: "Cluster GPU (%)", data: [64, 67, 71, 69, 73, 68], borderColor: "#3182F6", tension: 0.35 },
              { label: "Cluster CPU (%)", data: [42, 45, 48, 46, 50, 47], borderColor: "#22C55E", tension: 0.35 },
            ],
          },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } },
        });
        if (!RG.__sysChartTimer) {
          RG.__sysChartTimer = setInterval(async () => {
            const res = await ApiClient.fetchJson("/api/system", { system: DEMO_FALLBACK_DATA.system });
            const cpu = res.data?.system?.cpu_percent ?? 47;
            chart.data.datasets[1].data.shift();
            chart.data.datasets[1].data.push(cpu);
            chart.update("none");
          }, 5000);
        }
      }
    },
  };

  /* ------------------------------------------------------------------------
     11. Secondary Section Helpers (Braking Sim, Track Map, History, Cameras, Settings)
     ------------------------------------------------------------------------ */
  function initSecondarySections() {
    // AI Threshold Sliders
    [["confThresholdSlider", "confThresholdVal", ""], ["iouThresholdSlider", "iouThresholdVal", ""], ["persistenceFramesSlider", "persistenceFramesVal", " frames"]]
      .forEach(([sId, vId, suffix]) => {
        const s = document.getElementById(sId);
        const v = document.getElementById(vId);
        if (s && v) bindOnce(s, "input", () => { v.textContent = s.value + suffix; });
      });

    // Track Safety Inspector
    RG.selectTrackSegment = function (id, name, range, status, speed, weather, interlock) {
      const set = (elId, txt) => { const el = document.getElementById(elId); if (el) el.textContent = txt; };
      set("inspSegName", name);
      set("inspSegRange", range);
      set("inspSegInterlock", interlock);
      set("inspSegSpeed", `${speed} km/h`);
      set("inspSegWeather", weather);
      const interEl = document.getElementById("inspSegInterlock");
      if (interEl) interEl.className = `kv-val ${status === "clear" ? "text-green" : (status === "warning" ? "text-orange" : "text-red")}`;
      RG.showToast(`Inspecting ${id} (${name})`, "blue");
    };

    // Braking Simulation
    const speedEl = document.getElementById("simSpeed");
    const distEl = document.getElementById("simObstacleDist");
    if (speedEl && distEl) {
      const trainEl = document.getElementById("simTrainType");
      const railEl = document.getElementById("simRailCondition");
      const gradeEl = document.getElementById("simGradient");
      const chartCanvas = document.getElementById("brakingCurveChart");
      let brakingChart = null;
      if (chartCanvas && typeof Chart !== "undefined" && !chartCanvas.dataset.chartInit) {
        chartCanvas.dataset.chartInit = "1";
        brakingChart = new Chart(chartCanvas, {
          type: "line",
          data: { labels: [], datasets: [{ label: "Speed (km/h)", data: [], borderColor: "#3182F6", backgroundColor: "rgba(49, 130, 246, 0.14)", fill: true, tension: 0.25 }] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true }, x: {} } },
        });
      }

      const compute = () => {
        const speedKmh = Number(speedEl.value);
        const obstacleDist = Number(distEl.value);
        const baseDecel = Number(trainEl.selectedOptions[0].dataset.decel || 1.0);
        const adhesion = Number(railEl.value);
        const gradePct = Number(gradeEl.value);

        document.getElementById("simSpeedVal").textContent = `${speedKmh} km/h`;
        document.getElementById("simObstacleDistVal").textContent = `${obstacleDist} m`;
        document.getElementById("simTrackEndLabel").textContent = `Obstacle @ ${obstacleDist} m`;

        const v = speedKmh / 3.6;
        const reactionTime = 2.4;
        const reactionDist = v * reactionTime;
        const effDecel = Math.max(0.25, baseDecel * adhesion + (gradePct / 100) * 9.81);
        const totalStop = Math.round(reactionDist + (v * v) / (2 * effDecel));
        const stopTime = (reactionTime + v / effDecel).toFixed(1);
        const margin = obstacleDist - totalStop;

        document.getElementById("simReactionDist").textContent = `${Math.round(reactionDist)} m`;
        document.getElementById("simTotalStopDist").textContent = `${totalStop} m`;
        document.getElementById("simStopTime").textContent = `${stopTime} s`;

        const maxScale = Math.max(obstacleDist, totalStop, 1200);
        const pxStop = Math.min(660, Math.max(24, (totalStop / maxScale) * 660));
        const pxObs = Math.min(660, Math.max(24, (obstacleDist / maxScale) * 660));
        document.getElementById("simStopBar")?.setAttribute("width", String(pxStop));
        document.getElementById("simObstacleMarker")?.setAttribute("x", String(16 + pxObs));
        document.getElementById("simTrainMarker")?.setAttribute("cx", String(16 + pxStop));

        const banner = document.getElementById("simBanner");
        const title = document.getElementById("simVerdictTitle");
        const desc = document.getElementById("simVerdictDesc");
        const badge = document.getElementById("simMarginBadge");
        if (margin >= 0) {
          banner.className = "sim-result-banner safe";
          title.textContent = "SAFE CLEARANCE MARGIN";
          desc.textContent = "Train comes to a complete halt prior to obstacle boundary.";
          badge.className = "badge badge-green mono";
          badge.textContent = `+${margin} m MARGIN`;
          document.getElementById("simStopBar")?.setAttribute("fill", "#22C55E");
        } else {
          banner.className = "sim-result-banner danger";
          title.textContent = "COLLISION RISK — INSUFFICIENT STOPPING DISTANCE";
          desc.textContent = "Advance warning distance or speed restriction required.";
          badge.className = "badge badge-red mono";
          badge.textContent = `${margin} m DEFICIT`;
          document.getElementById("simStopBar")?.setAttribute("fill", "#EF4444");
        }

        if (brakingChart) {
          const labels = [];
          const vals = [];
          const totalT = Number(stopTime);
          for (let i = 0; i <= 8; i++) {
            const t = (totalT * i) / 8;
            labels.push(`${t.toFixed(1)}s`);
            vals.push(t <= reactionTime ? speedKmh : Math.round(Math.max(0, speedKmh - effDecel * (t - reactionTime) * 3.6)));
          }
          brakingChart.data.labels = labels;
          brakingChart.data.datasets[0].data = vals;
          brakingChart.update();
        }
      };

      [speedEl, distEl, trainEl, railEl, gradeEl].forEach((el) => bindOnce(el, "input", compute));
      bindOnce(document.getElementById("runBrakingSimBtn"), "click", () => {
        compute();
        RG.showToast("Braking physics curve recalculated", "blue");
      });
      compute();
    }

    // Detection History Search & CSV Export
    const histTable = document.getElementById("historyTable");
    if (histTable) {
      const hSearch = document.getElementById("historySearch");
      const hRisk = document.getElementById("historyRiskFilter");
      const filterHist = () => {
        const q = (hSearch?.value || "").toLowerCase();
        const risk = hRisk?.value || "all";
        histTable.querySelectorAll("tbody tr").forEach((tr) => {
          tr.style.display = tr.textContent.toLowerCase().includes(q) && (risk === "all" || tr.dataset.risk === risk) ? "" : "none";
        });
      };
      bindOnce(hSearch, "input", filterHist);
      bindOnce(hRisk, "change", filterHist);
      bindOnce(document.getElementById("exportHistoryCsvBtn"), "click", () => {
        const rows = Array.from(histTable.querySelectorAll("tr")).filter((r) => r.style.display !== "none");
        const csv = rows.map((r) => Array.from(r.querySelectorAll("th,td")).map((c) => `"${c.textContent.trim().replace(/"/g, '""')}"`).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "railguard_detection_history.csv";
        a.click();
        URL.revokeObjectURL(url);
        RG.showToast("Detection history CSV exported", "green");
      });
    }

    // Settings Tabs
    const tabBtns = document.querySelectorAll("#settingsTabs .tab-btn");
    tabBtns.forEach((btn) => {
      bindOnce(btn, "click", () => {
        tabBtns.forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.tab)?.classList.add("active");
      });
    });
  }

  RG.toggleCamera = async function (camId, checkbox) {
    const res = await ApiClient.fetchJson(`/api/cameras/${camId}/toggle`, null, { method: "POST" });
    if (res.fromFallback || !res.data?.ok) {
      if (checkbox) checkbox.checked = !checkbox.checked;
      RG.showToast("Could not toggle camera stream", "red");
      return;
    }
    const cam = res.data.camera;
    const row = document.querySelector(`tr[data-cam-row="${camId}"]`);
    if (row) {
      row.querySelector(".cam-spec-cell").textContent = `${cam.resolution} • ${cam.fps} FPS • ${cam.bitrate}`;
      row.querySelector(".cam-status-cell").innerHTML = cam.status === "offline"
        ? '<span class="badge badge-neutral">OFFLINE</span>'
        : '<span class="badge badge-green">ONLINE</span>';
    }
    RG.showToast(`${camId} stream ${cam.status === "offline" ? "disabled" : "enabled"}`, cam.status === "offline" ? "orange" : "green");
  };

  RG.openAddCameraModal = function () {
    RG.openModal(
      "Register Trackside Camera",
      `<div class="stack-md">
         <div class="field"><label class="field-label">Camera ID</label><input class="input mono" value="CAM-25"></div>
         <div class="field"><label class="field-label">Location Name</label><input class="input" placeholder="e.g. East Junction Bridge"></div>
         <div class="field"><label class="field-label">Sensor Type</label><select class="select"><option>Optical 4K + IR</option><option>Thermal FLIR</option></select></div>
       </div>`,
      `<button type="button" class="btn btn-ghost" onclick="RailGuard.closeModal()">Cancel</button>
       <button type="button" class="btn btn-primary" onclick="RailGuard.showToast('Camera registration queued (UI Preview)', 'green'); RailGuard.closeModal();">Save Camera</button>`
    );
  };

  RG.openInviteUserModal = function () {
    RG.openModal(
      "Add Control Room Operator",
      `<div class="stack-md">
         <div class="field"><label class="field-label">Full Name</label><input class="input" placeholder="Operator name"></div>
         <div class="field"><label class="field-label">Email</label><input class="input" placeholder="operator@railguard.ai"></div>
         <div class="field"><label class="field-label">RBAC Role</label><select class="select"><option>Signal Operator</option><option>AI Safety Engineer</option><option>Safety Auditor</option></select></div>
       </div>`,
      `<button type="button" class="btn btn-ghost" onclick="RailGuard.closeModal()">Cancel</button>
       <button type="button" class="btn btn-primary" onclick="RailGuard.showToast('Operator invitation issued (UI Preview)', 'green'); RailGuard.closeModal();">Send Invite</button>`
    );
  };

  /* ------------------------------------------------------------------------
     12. Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    ChartsModule.initDefaults();
    SidebarModule.init();
    StatsModule.init();
    NotificationsModule.init();
    SearchModule.init();
    LiveMonitorModule.init();
    AlertsModule.init();
    ChartsModule.initOverviewCharts();
    ChartsModule.initSectionCharts();
    initSecondarySections();
  });
})(window.RailGuard);
