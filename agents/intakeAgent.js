const ALLOWED_MIME_TYPES = Object.freeze(["image/jpeg", "image/png", "image/webp"]);
const MAX_BASE64_LENGTH = 10 * 1024 * 1024;
const MAX_SECTOR_LENGTH = 160;
const MAX_PLATFORM_LENGTH = 120;

function sanitizeText(value, maxLen, fallback) {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[<>]/g, "").trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function clampFinite(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function runImageryIntakeAgent(input) {
  const safeInput = input && typeof input === "object" ? input : {};
  const isSimulation = Boolean(safeInput.isSimulation);

  const sector = sanitizeText(safeInput.sector, MAX_SECTOR_LENGTH, "Adyar Coastal Flood Sector, Chennai");
  const platform = sanitizeText(safeInput.platform, MAX_PLATFORM_LENGTH, "UAV Optical RGB (Edge Ready)");

  const lat = clampFinite(safeInput.lat, -90, 90, 13.0067);
  const lng = clampFinite(safeInput.lng, -180, 180, 80.2565);
  const altitudeM = clampFinite(safeInput.altitudeM, 5, 2000, 110);
  const focalLengthMm = clampFinite(safeInput.focalLengthMm, 4, 200, 24);
  const timestamp = new Date().toISOString();

  if (!isSimulation) {
    if (typeof safeInput.imageBase64 !== "string" || safeInput.imageBase64.length === 0) {
      return {
        ok: false,
        status: 400,
        error: "Image payload is required for live 6-agent assessment."
      };
    }
    if (safeInput.imageBase64.length > MAX_BASE64_LENGTH) {
      return {
        ok: false,
        status: 413,
        error: "Encoded image exceeds maximum allowed size."
      };
    }
    if (typeof safeInput.mimeType !== "string" || !ALLOWED_MIME_TYPES.includes(safeInput.mimeType)) {
      return {
        ok: false,
        status: 415,
        error: "Unsupported image format. Use JPEG, PNG, or WEBP."
      };
    }
  }

  return {
    ok: true,
    data: {
      mode: isSimulation ? "SIMULATION" : "LIVE_GEMINI",
      isSimulation,
      sector,
      platform,
      gnss: { lat, lng },
      altitudeM,
      focalLengthMm,
      timestamp,
      validationStatus: "VERIFIED_TELEMETRY_ENVELOPE"
    }
  };
}

module.exports = { runImageryIntakeAgent };
