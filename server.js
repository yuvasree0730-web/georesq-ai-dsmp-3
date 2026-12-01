const path = require("path");
const express = require("express");
const { runSixAgentPipeline } = require("./agents/orchestrator");

const app = express();
const PORT = process.env.PORT || 3000;

app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  next();
});

app.use(express.json({ limit: "8mb" }));
app.use(express.static(path.join(__dirname, "public"), { maxAge: "1h", etag: true }));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "GeoResQ AI",
    alignment: "ISRO DMSP",
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

app.post("/api/assess", async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ error: "Invalid JSON request body." });
    }
    const outcome = await runSixAgentPipeline(req.body);
    if (!outcome.ok) {
      return res.status(outcome.status || 400).json({ error: outcome.error });
    }
    return res.json(outcome.result);
  } catch (err) {
    const status = Number.isInteger(err && err.statusCode) ? err.statusCode : 500;
    const message =
      status === 503
        ? "Live AI service is not configured on the server."
        : "Failed to complete 6-agent disaster assessment.";
    return res.status(status).json({ error: message });
  }
});

app.use((err, req, res, next) => {
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ error: "Payload exceeds 8MB limit." });
  }
  if (err && err.status === 400) {
    return res.status(400).json({ error: "Malformed request payload." });
  }
  return res.status(500).json({ error: "Internal server error." });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`GeoResQ AI server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
