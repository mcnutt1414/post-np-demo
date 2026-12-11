import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT || 3456);

// Resolve from sibling umbrella submodules if present, otherwise from installed packages
const coreMod = fs.existsSync(path.join(__dirname, "../core/index.js"))
  ? await import("../core/index.js")
  : await import("post-np-core");
const agentMod = fs.existsSync(path.join(__dirname, "../agent/index.js"))
  ? await import("../agent/index.js")
  : await import("post-np-agent");

const { createDemoRegistry, GlobalNetworkSimulator } = coreMod;
const { PersonalSecurityAgent } = agentMod;

let registry = createDemoRegistry();
let agent = new PersonalSecurityAgent(registry, { enabled: false, guardedUserId: "granny" });
let globalSim = new GlobalNetworkSimulator();

const PAGE_ROUTES = {
  "/": "bank-demo.html",
  "/deeds": "bank-demo.html",
  "/home": "bank-demo.html",
  "/bank-demo": "bank-demo.html",
  "/app-demo": "app-demo.html",
  "/agent": "agent.html",
  "/quantum-lab": "quantum-lab.html",
  "/custodians": "custodians.html",
  "/global-network": "global-network.html",
  "/ledger": "ledger.html",
  "/brief": "whitepaper.html",
  "/whitepaper": "whitepaper.html",
};

const STATIC_ASSETS = {
  "/styles.css": { file: "styles.css", type: "text/css; charset=utf-8" },
  "/shared.js": { file: "shared.js", type: "application/javascript; charset=utf-8" },
  "/walkthrough-modal.js": { file: "walkthrough-modal.js", type: "application/javascript; charset=utf-8" },
  "/mosaic-shader.js": { file: "mosaic-shader.js", type: "application/javascript; charset=utf-8" },
  "/world-map.svg": { file: "world-map.svg", type: "image/svg+xml; charset=utf-8" },
};

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function getFullState() {
  return {
    ...registry.getSnapshot(),
    agent: agent.inspect(),
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);

    // Dedicated multi-page HTML routes
    if (req.method === "GET" && PAGE_ROUTES[url.pathname]) {
      const html = fs.readFileSync(path.join(PUBLIC_DIR, PAGE_ROUTES[url.pathname]), "utf8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    }

    // Shared CSS/JS assets
    if (req.method === "GET" && STATIC_ASSETS[url.pathname]) {
      const asset = STATIC_ASSETS[url.pathname];
      const content = fs.readFileSync(path.join(PUBLIC_DIR, asset.file), "utf8");
      res.writeHead(200, { "Content-Type": asset.type });
      return res.end(content);
    }

    // API routes
    if (req.method === "GET" && url.pathname === "/api/state") {
      return sendJson(res, 200, getFullState());
    }

    if (req.method === "GET" && url.pathname === "/api/network1000") {
      return sendJson(res, 200, globalSim.getSummary());
    }

    if (req.method === "POST") {
      const body = await readBody(req);

      if (url.pathname === "/api/network1000/scenario") {
        const summary = globalSim.applyScenario(body);
        return sendJson(res, 200, { ok: true, network: summary });
      }

      if (url.pathname === "/api/network1000/reset") {
        const summary = globalSim.resetHealthy();
        return sendJson(res, 200, { ok: true, network: summary });
      }

      if (url.pathname === "/api/agent/toggle") {
        agent.setEnabled(body.enabled);
        return sendJson(res, 200, { ok: true, state: getFullState() });
      }

      if (url.pathname === "/api/agent/guard") {
        agent.setGuardedUser(body.userId);
        return sendJson(res, 200, { ok: true, state: getFullState() });
      }

      if (url.pathname === "/api/agent/auto-defend") {
        const result = agent.autoDefend();
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/property/mint") {
        const id = body.id || `PROP-${Date.now().toString(36).toUpperCase()}`;
        const result = registry.mintProperty({
          id,
          title: body.title,
          assetType: body.assetType || "Real Estate",
          valuationUsd: Number(body.valuationUsd || 250000),
          location: body.location || "United States",
          ownerId: body.ownerId,
        });
        return sendJson(res, 200, { ok: true, ...result, state: getFullState() });
      }

      if (url.pathname === "/api/transfer/initiate") {
        const result = registry.initiateTransfer({
          propertyId: body.propertyId,
          sellerId: body.sellerId,
          buyerId: body.buyerId,
          salePriceUsd: body.salePriceUsd,
          forceTimeLock: Boolean(body.forceTimeLock),
        });
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/transfer/finalize") {
        const result = registry.finalizeTransfer(body.transferId, body.approvedBy);
        return sendJson(res, result.ok ? 200 : 400, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/transfer/freeze") {
        const result = registry.freezeTransfer(body.transferId, body.reason);
        return sendJson(res, result.ok ? 200 : 400, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/property/refresh") {
        const result = registry.refreshPropertyShares(body.propertyId, body.triggeredBy || "Manual");
        return sendJson(res, result.ok ? 200 : 400, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/user/refill-otp") {
        const result = registry.refillUserOtpPool(body.userId);
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/session/login") {
        const result = registry.loginSession(body.userId || "granny", Number(body.batchSize || 10));
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/session/action") {
        const result = registry.performSessionAction(body.userId || "granny", body.actionLabel || "App Action");
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/session/refresh") {
        const result = registry.refreshSessionBatch(body.userId || "granny", Number(body.batchSize || 10));
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/session/logout") {
        const result = registry.logoutSession(body.userId || "granny");
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/simulate/replay") {
        const result = registry.simulateReplayAttack(body.userId || "granny");
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/simulate/spoof-node") {
        const result = registry.simulateSpoofedNodeAttack();
        return sendJson(res, 200, { ...result, state: getFullState() });
      }

      if (url.pathname === "/api/simulate/compromise-node") {
        registry.cluster.setNodeCompromised(body.nodeId, body.compromised);
        return sendJson(res, 200, { ok: true, state: getFullState() });
      }

      if (url.pathname === "/api/reset") {
        registry = createDemoRegistry();
        agent = new PersonalSecurityAgent(registry, { enabled: false, guardedUserId: "granny" });
        globalSim = new GlobalNetworkSimulator();
        return sendJson(res, 200, { ok: true, state: getFullState() });
      }
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err.message });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Property Rights Registry & Security Agent running at http://127.0.0.1:${PORT}`);
});
