import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import {
  tryLocalCerdasCermatFast,
  getTargetGateMetrics,
  getQuestionTargetShadowMetrics,
} from "./server/aiEngine";
import { isGroqAvailable } from "./server/groqEngine";
import { isTavilyAvailable } from "./server/tavilySearch";
import { isSerperAvailable } from "./server/serperSearch";
import { knowledgeGraphStore } from "./server/knowledgeGraphStore";
import { isBangunWebAvailable } from "./server/bangunWebEngine";
import { ENGINE_CACHE_VERSION } from "./server/learnedCache";
import { isProviderHealthy } from "./server/providerHealth";
import { APP_VERSION_NUMBER } from "./src/constants/appVersion";
import {
  handleGetAuthStatus,
  handleSetupFirstPin,
  handleVerifyPin,
  requirePinAuth,
  authRateLimit,
  parseTrustProxySetting,
} from "./server/pinAuth";
import { expensiveRateLimit } from "./server/requestGuards";
import { blockPrivatePaths, defaultBundledServerToProduction, VITE_FS_DENY } from "./server/privatePathGuard";
import { clientDisconnectSignal } from "./server/serverHelpers";
import { getPipeLatencyMetrics } from "./server/pipeLatencyMetrics";
import { getHandledCatchSummary, recordHandledCatch } from "./shared/catchTelemetry";
import { registerAnswerRoutes, handleVerifyRoute } from "./server/routes/answerRoutes";
import { registerDuelRoutes } from "./server/routes/duelRoutes";
import { getQuestionIdentityShadowMetrics } from "./server/questionIdentityShadow";
import { registerErrorAndCurationRoutes } from "./server/routes/errorAndCurationRoutes";
import { registerDeepseekAndBalanceRoutes } from "./server/routes/deepseekAndBalanceRoutes";

dotenv.config();
defaultBundledServerToProduction();

const app = express();
const PORT = 3000;

// Only trust forwarding headers when the owner explicitly opts in via
// TRUST_PROXY (e.g. TRUST_PROXY=1 behind Cloud Run). By default req.ip is
// the socket address, so clients cannot spoof x-forwarded-for to bypass
// the PIN lockout. See parseTrustProxySetting in server/pinAuth.ts.
app.set("trust proxy", parseTrustProxySetting());

// Berkas privat (.data/pin-auth.json, .env, server/data) tidak pernah tersaji.
app.use(blockPrivatePaths);

// Body limits split by route: image-bearing answer routes may carry base64
// photos; everything else stays small so a huge JSON body cannot be used to
// exhaust memory before auth/validation even runs.
const IMAGE_ROUTE_RE = /^\/api\/cerdas-cermat\/(answer|stream|duel)$/;
app.use((req, res, next) => {
  const limit = IMAGE_ROUTE_RE.test(req.path) ? "15mb" : "256kb";
  express.json({ limit })(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: "64kb" }));

// Health check endpoint: public liveness + non-sensitive version fields so
// the deployment pipeline can verify the live build without guessing from
// the bundle. No configuration, provider, model, or secret details.
app.get("/api/health", (_req, res) => {
  res.set("Cache-Control", "no-cache, no-store, must-revalidate");
  res.json({ status: "ok", app: "CERDAS CERMAT AI", version: APP_VERSION_NUMBER, cacheVersion: ENGINE_CACHE_VERSION });
});

// Private Owner PIN Authentication Routes (public before unlock)
app.get("/api/auth/status", handleGetAuthStatus);
app.post("/api/auth/setup-pin", authRateLimit, handleSetupFirstPin);
app.post("/api/auth/verify-pin", authRateLimit, handleVerifyPin);

// PIN-protected lightweight AI provider readiness summary (strictly boolean/numeric, zero secret exposure, bypasses expensiveRateLimit)
app.get("/api/cerdas-cermat/providers", requirePinAuth, (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const deepseekConfigured = isBangunWebAvailable();
  const groqConfigured = isGroqAvailable();
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
  const tavilyConfigured = isTavilyAvailable();
  const serperConfigured = isSerperAvailable();
  const kgStats = knowledgeGraphStore.getStats();
  return res.json({
    success: true,
    data: {
      local: {
        configured: true,
        healthy: true,
        factCount: kgStats.totalFacts,
        approvedCount: kgStats.approvedCount,
        packCount: kgStats.packCount,
      },
      deepseek: { configured: deepseekConfigured, healthy: deepseekConfigured && isProviderHealthy("DEEPSEEK") },
      groq: { configured: groqConfigured, healthy: groqConfigured && isProviderHealthy("GROQ") },
      gemini: { configured: geminiConfigured, healthy: geminiConfigured && isProviderHealthy("GEMINI") },
      search: { configured: true, serperConfigured, tavilyConfigured, wikiEnabled: true },
      pipeMetrics: getPipeLatencyMetrics(),
    },
  });
});

// PIN-protected aggregate p50/p95 pipe latency & privacy-safe catch counters (zero Q/A text)
app.get("/api/cerdas-cermat/pipe-metrics", requirePinAuth, (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  return res.json({
    success: true,
    data: {
      pipes: getPipeLatencyMetrics(),
      handledCatches: getHandledCatchSummary(),
    },
  });
});

// Enforce server-side PIN session verification on all protected AI, benchmark, and balance routes
app.use("/api/cerdas-cermat", requirePinAuth, expensiveRateLimit);
app.use("/api/benchmark", requirePinAuth, expensiveRateLimit);
app.use("/api/bangunweb", requirePinAuth);

// Agregat metadata gerbang target + shadow + fallback + ledger (di balik PIN
// lewat app.use /api/cerdas-cermat). Hanya angka/kategori, tanpa isi soal/jawaban.
app.get("/api/cerdas-cermat/target-gate-metrics", (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  return res.json({
    success: true,
    data: { gate: getTargetGateMetrics(), shadow: getQuestionTargetShadowMetrics(), identity: getQuestionIdentityShadowMetrics() },
  });
});

// Modular route registrations
registerAnswerRoutes(app);

// Silent Dual-Stage Background Auto-Verification (thin mount retains clientDisconnectSignal wiring)
app.post("/api/cerdas-cermat/verify", async (req, res) => {
  const verifySignal = clientDisconnectSignal(req, res);
  await handleVerifyRoute(req, res, verifySignal);
});

registerDuelRoutes(app);
registerErrorAndCurationRoutes(app);
registerDeepseekAndBalanceRoutes(app);

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, fs: { deny: VITE_FS_DENY } },
      appType: "spa",
    });
    // Vite 6 middlewareMode with hmr:false still injects /@vite/client with
    // hmrPort=24678 and calls transport.connect(...), which throws
    // "Error: WebSocket closed without opened." when no WS server is attached.
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (!result) return next();
        const patched = result.code
          .replace(
            "transport.connect(createHMRHandler(handleMessage));",
            "/* HMR disabled: skip WebSocket connection */",
          )
          .replace(
            'throw new Error("send was called before connect");',
            "return;",
          )
          .replace(
            'throw new Error("invoke was called before connect");',
            "return;",
          );
        res.setHeader("Cache-Control", "no-store");
        res.type("application/javascript").send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    // Round18 cache headers: hashed Vite assets are immutable for a year;
    // index.html must never be cached so a fresh publish is picked up at once.
    app.use("/assets", express.static(path.join(distPath, "assets"), {
      maxAge: "1y", immutable: true,
      setHeaders: (res) => res.setHeader("Cache-Control", "public, max-age=31536000, immutable"),
    }));
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html")) res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      },
    }));
    app.get("*", (_req, res) => {
      res.set("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[CERDAS CERMAT AI] Server running on http://0.0.0.0:${PORT}`);
    // Warm the local solver pipeline (JIT + lazy indexes) so the first
    // real question after a cold start does not pay the ~10x cold cost.
    // Local-only probes: zero external calls, zero token spend.
    void (async () => {
      const probes = [
        "Ibu kota negara Jepang adalah kota apa?",
        "Berapakah 15% dari 2400?",
        "Planet terdekat dari Matahari adalah planet apa?",
        "Sungai terpanjang di Pulau Kalimantan adalah sungai apa?",
        "Siapa Ketua Mahkamah Agung RI saat ini?",
        "Apa nama stadion kandang klub sepak bola xzq99 warm probe?",
      ];
      for (const q of probes) {
        try {
          await tryLocalCerdasCermatFast(q, "AUTO");
        } catch (err) {
          recordHandledCatch("server.warmup", err);
        }
      }
    })();
  });
}

startServer();

