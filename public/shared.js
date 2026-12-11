// Shared App Shell (Fixed Black Sidebar + Clean Topbar + Inline Audit Log Modal)

const PAGE_META = {
  "/": { title: "Private Bank & Deeds", sub: "Major assets, escrow & 0ms atomic title settlement" },
  "/bank-demo": { title: "Private Bank & Deeds", sub: "Major assets, escrow & 0ms atomic title settlement" },
  "/app-demo": { title: "Pay & Chat App", sub: "1 ID-OTP login → everyday actions → auto-refreshing codes" },
  "/agent": { title: "Security Agent", sub: "Zero-custody watchtower that protects your deeds without holding keys" },
  "/quantum-lab": { title: "Quantum Key Lab", sub: "50/50 photon splitter QRNG, 100-OTP codebook & Shamir" },
  "/custodians": { title: "5-Vault Custodians", sub: "Sealed-OTP inter-node mesh & live attack tests" },
  "/global-network": { title: "1,000-Node Global Net", sub: "Decentralized world map, seizures & OS zero-day tests" },
  "/ledger": { title: "Audit Ledger", sub: "Immutable deeds, sessions & security proof log" },
  "/whitepaper": { title: "Research White Paper", sub: "Algorithms, proofs, empirical findings & 1,000-node scaling" },
  "/brief": { title: "Research White Paper", sub: "Algorithms, proofs, empirical findings & 1,000-node scaling" },
};

const ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg>`,
  chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  agent: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 4 6v6c0 5 3.4 9.3 8 10 4.6-.7 8-5 8-10V6l-8-4z"/></svg>`,
  lab: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83"/></svg>`,
  vaults: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="3"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  paper: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>`,
};

window.SD = {
  state: null,
  activeUserId: sessionStorage.getItem("sd_active_user") || "granny",
  auditFilter: "ALL",

  showToast(msg) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 4500);
  },

  mountAuditModal() {
    if (document.getElementById("auditDrawer")) return;
    const drawer = document.createElement("aside");
    drawer.id = "auditDrawer";
    drawer.className = "audit-drawer";
    drawer.setAttribute("aria-label", "Live Audit Ledger Sidebar");
    drawer.innerHTML = `
      <div class="audit-modal-head">
        <div>
          <div style="font-weight:700; font-size:14.5px; color:#fff;">Live Audit Ledger</div>
          <div class="muted" style="font-size:11.5px;">Streams real-time events as you use the demo</div>
        </div>
        <button class="btn-ghost" id="closeAuditModalBtn" style="padding:4px 10px;">✕</button>
      </div>
      <div class="audit-modal-body">
        <div class="filter-pills" id="auditModalFilters">
          <button data-f="ALL" class="active">All</button>
          <button data-f="TRANSFERS">Deeds</button>
          <button data-f="SESSIONS">Sessions</button>
          <button data-f="SECURITY">Security</button>
          <button data-f="KEYS">Keys</button>
        </div>
        <div id="auditModalList"></div>
      </div>
    `;
    document.body.appendChild(drawer);

    document.getElementById("closeAuditModalBtn").addEventListener("click", () => {
      drawer.classList.remove("open");
    });
    document.querySelectorAll("#auditModalFilters button").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.auditFilter = btn.dataset.f;
        document.querySelectorAll("#auditModalFilters button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.renderAuditModal();
      });
    });
  },

  toggleAuditDrawer(filter = "ALL") {
    this.mountAuditModal();
    const drawer = document.getElementById("auditDrawer");
    if (drawer.classList.contains("open") && filter === this.auditFilter) {
      drawer.classList.remove("open");
      return;
    }
    this.openAuditModal(filter);
  },

  openAuditModal(filter = "ALL") {
    this.mountAuditModal();
    this.auditFilter = filter;
    document.querySelectorAll("#auditModalFilters button").forEach((b) => {
      b.classList.toggle("active", b.dataset.f === filter);
    });
    this.renderAuditModal();
    document.getElementById("auditDrawer").classList.add("open");
  },

  renderAuditModal() {
    const listEl = document.getElementById("auditModalList");
    if (!listEl || !this.state) return;
    const f = this.auditFilter;
    const entries = [...this.state.ledger].reverse().filter((e) => {
      if (f === "ALL") return true;
      if (f === "TRANSFERS") return ["OWNERSHIP_TRANSFERRED", "TRANSFER_TIMELOCKED", "PROPERTY_REGISTERED"].includes(e.type);
      if (f === "SESSIONS") return ["SESSION_LOGIN", "SESSION_REFRESHED", "SESSION_ACTION", "SESSION_LOGOUT"].includes(e.type);
      if (f === "SECURITY") return ["ATTACK_BLOCKED", "TRANSFER_REJECTED", "TRANSFER_FROZEN", "NODE_COMPROMISED"].includes(e.type);
      if (f === "KEYS") return ["SHAMIR_SHARES_REFRESHED", "OTP_POOL_REFILLED", "USER_PAIRED"].includes(e.type);
      return true;
    });

    listEl.innerHTML = entries.length
      ? entries.map((e) => `
          <div class="ledger-entry ${e.type}">
            <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px;">
              <strong class="mono" style="font-size:11.5px; color:#fff;">${e.type}</strong>
              <span class="muted mono" style="font-size:11px;">${new Date(e.timestamp).toLocaleTimeString()}</span>
            </div>
            <div style="font-size:13px; color:#e5e5e5;">${e.summary}</div>
            ${e.detail ? `<div class="muted mono" style="margin-top:4px; font-size:11px;">${e.detail}</div>` : ""}
          </div>
        `).join("")
      : `<div class="muted" style="padding:20px 0; text-align:center;">No events in this category yet.</div>`;
  },

  mountShell(activeRoute) {
    const meta = PAGE_META[activeRoute] || PAGE_META["/"];
    const oldContainer = document.querySelector(".container");
    const pageNodes = Array.from(oldContainer.children).filter((el) => el.id !== "app-shell");

    const layout = document.createElement("div");
    layout.className = "app-layout";
    layout.innerHTML = `
      <aside class="sidebar" id="sidebar">
        <div>
          <div class="sidebar-brand">
            <div class="brand-icon">NP</div>
            <div>
              <h1>Post-NP Security</h1>
              <span>INFORMATIC PROTOCOL</span>
            </div>
          </div>

          <div class="nav-group-label">Crypto &amp; Network Labs</div>
          <nav class="sidebar-nav">
            <a href="/quantum-lab" class="${activeRoute === "/quantum-lab" ? "active" : ""}">${ICONS.lab} Quantum Key Lab</a>
            <a href="/custodians" class="${activeRoute === "/custodians" ? "active" : ""}">${ICONS.vaults} 5-Vault Custodians</a>
            <a href="/global-network" class="${activeRoute === "/global-network" ? "active" : ""}">${ICONS.globe} 1,000-Node Global Net</a>
          </nav>

          <div class="nav-group-label">Demos</div>
          <nav class="sidebar-nav">
            <a href="/" class="${activeRoute === "/" || activeRoute === "/bank-demo" ? "active" : ""}">${ICONS.home} Private Bank &amp; Deeds</a>
            <a href="/app-demo" class="${activeRoute === "/app-demo" ? "active" : ""}">${ICONS.chat} Pay &amp; Chat App</a>
            <a href="/agent" class="${activeRoute === "/agent" ? "active" : ""}">${ICONS.agent} Security Agent <span id="sideAgentPill" class="nav-pill">OFF</span></a>
          </nav>

          <div class="nav-group-label">Research</div>
          <nav class="sidebar-nav">
            <a href="/whitepaper" class="${activeRoute === "/whitepaper" || activeRoute === "/brief" ? "active" : ""}">${ICONS.paper} Research White Paper</a>
          </nav>
        </div>

        <div class="sidebar-footer">
          <div class="cluster-mini" style="margin-bottom:2px;">
            <div style="font-size:10px; text-transform:uppercase; letter-spacing:0.08em; color:var(--muted); margin-bottom:5px;">Signed In As</div>
            <select id="activeUserSelect" style="width:100%; background:#0a0a0a; border-color:var(--border-strong); font-size:12.5px; padding:6px 8px;"></select>
          </div>
          <div class="cluster-mini" id="sidebarClusterStatus">
            <div><strong style="color:#fff;">Cluster:</strong> 5/5 Honest Vaults</div>
            <div><strong style="color:#fff;">Crypto:</strong> GF(2¹²⁷−1) IT-MPC</div>
          </div>
          <button class="btn-ghost" id="openWalkthroughFooterBtn" style="width:100%; font-size:12px;">Guided Walkthrough</button>
          <button class="btn-ghost" id="resetDemoBtn" style="width:100%; font-size:12px;">Reset Demo State</button>
        </div>
      </aside>

      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar-title">
            <button class="mobile-menu-btn" id="mobileMenuBtn">☰</button>
            <div>
              <h2>${meta.title}</h2>
              <p>${meta.sub}</p>
            </div>
          </div>
          <div class="toolbar">
            <button id="openAuditLogBtn" class="btn-ghost" style="padding:6px 10px; font-size:12px;">Audit Log <span id="topLedgerPill" class="nav-pill" style="margin-left:5px;">0</span></button>
            <a href="/agent" id="agentStatusLink" class="badge" style="text-decoration:none; padding:6px 10px;">Agent: OFF</a>
          </div>
        </header>
        <main class="page-content" id="pageContent"></main>
      </div>
    `;

    const contentMount = layout.querySelector("#pageContent");
    pageNodes.forEach((node) => contentMount.appendChild(node));
    oldContainer.replaceWith(layout);

    this.mountAuditModal();

    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });

    document.getElementById("openWalkthroughFooterBtn").addEventListener("click", () => {
      if (window.openWalkthroughPopup) window.openWalkthroughPopup(0);
    });

    document.getElementById("openAuditLogBtn").addEventListener("click", () => {
      this.toggleAuditDrawer("ALL");
    });

    document.getElementById("activeUserSelect").addEventListener("change", async (e) => {
      this.activeUserId = e.target.value;
      sessionStorage.setItem("sd_active_user", this.activeUserId);
      await this.api("/api/agent/guard", { userId: this.activeUserId });
      const u = this.state.users.find((x) => x.id === this.activeUserId);
      this.showToast(`Now acting as ${u?.name}`);
    });

    document.getElementById("resetDemoBtn").addEventListener("click", async () => {
      this.activeUserId = "granny";
      sessionStorage.setItem("sd_active_user", "granny");
      await this.api("/api/reset", {});
      this.showToast("Demo reset to initial state.");
    });
  },

  syncShell(state) {
    this.state = state;
    const sel = document.getElementById("activeUserSelect");
    if (sel) {
      sel.innerHTML = state.users
        .map((u) => `<option value="${u.id}" ${u.id === this.activeUserId ? "selected" : ""}>${u.name} (${u.remainingOtps} OTPs)</option>`)
        .join("");
    }

    const link = document.getElementById("agentStatusLink");
    const sideAgentPill = document.getElementById("sideAgentPill");
    if (link) {
      if (state.agent.enabled) {
        link.textContent = `Agent: ON (${state.agent.threatLevel})`;
        link.className = `badge ${state.agent.threatLevel === "GREEN" ? "green" : state.agent.threatLevel === "AMBER" ? "amber" : "red"}`;
        if (sideAgentPill) {
          sideAgentPill.textContent = "ON";
          sideAgentPill.style.color = "var(--success)";
          sideAgentPill.style.borderColor = "rgba(34, 197, 94, 0.5)";
        }
      } else {
        link.textContent = "Agent: OFF";
        link.className = "badge";
        if (sideAgentPill) {
          sideAgentPill.textContent = "OFF";
          sideAgentPill.style.color = "var(--muted)";
          sideAgentPill.style.borderColor = "var(--border)";
        }
      }
    }

    const topLedgerPill = document.getElementById("topLedgerPill");
    if (topLedgerPill) topLedgerPill.textContent = state.ledger.length;

    const clusterMini = document.getElementById("sidebarClusterStatus");
    if (clusterMini) {
      const honest = state.custodians.filter((c) => !c.compromised).length;
      clusterMini.innerHTML = `
        <div><strong style="color:#fff;">Cluster:</strong> <span style="color:${honest >= 4 ? "var(--success)" : "var(--danger)"}">${honest}/5 Honest Vaults</span></div>
        <div><strong style="color:#fff;">Crypto:</strong> GF(2¹²⁷−1) IT-MPC</div>
      `;
    }

    // Keep audit right sidebar fresh if currently open
    const drawer = document.getElementById("auditDrawer");
    if (drawer && drawer.classList.contains("open")) {
      this.renderAuditModal();
    }

    if (typeof window.renderPage === "function") {
      window.renderPage(state);
    }
  },

  async refresh() {
    const res = await fetch("/api/state");
    const data = await res.json();
    this.syncShell(data);
    return data;
  },

  async api(path, body) {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json();
    if (data.state) this.syncShell(data.state);
    else await this.refresh();
    return data;
  },

  async init(activeRoute) {
    this.mountShell(activeRoute);
    await this.refresh();
    // Auto-open the minimalist slideshow once on first visit to the landing page
    const skipWt = new URLSearchParams(window.location.search).has("noWalkthrough");
    if (
      !skipWt &&
      (activeRoute === "/" || activeRoute === "/bank-demo") &&
      !sessionStorage.getItem("sd_walkthrough_seen") &&
      window.openWalkthroughPopup
    ) {
      sessionStorage.setItem("sd_walkthrough_seen", "1");
      setTimeout(() => window.openWalkthroughPopup(0), 260);
    }
  },
};
