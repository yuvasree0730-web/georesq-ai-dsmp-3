const { runImageryIntakeAgent } = require("./intakeAgent");
const { runComputerVisionAgent } = require("./visionAgent");
const { runDamageAssessmentAgent } = require("./damageAgent");
const { runGeoreferencingAgent } = require("./georefAgent");
const { runSpatialIntelligenceAgent } = require("./spatialAgent");
const { runEmergencyResponseAgent } = require("./responseAgent");

const GEMINI_PROMPT =
  "You are a disaster assessment vision analyst aligned with ISRO DMSP workflows. " +
  "Return ONLY strict JSON with keys: " +
  "detections: array of { label: 'person'|'vehicle'|'building', confidence: number (0..1), bbox: [ymin, xmin, ymax, xmax] (0..1000) }, " +
  "severity: 'LOW'|'MODERATE'|'HIGH'|'CRITICAL', " +
  "affectedAreaSqM: number, " +
  "temporalSummary: string, " +
  "priorities: array of { code: string, level: string, zone: string, action: string, rationale: string }.";

let cachedClient = null;
let cachedKey = "";

function getGeminiClient(apiKey) {
  if (!cachedClient || cachedKey !== apiKey) {
    const genaiModule = require("@google/genai");
    const GoogleGenAICtor = genaiModule.GoogleGenAI || genaiModule.default;
    cachedClient = new GoogleGenAICtor({ apiKey });
    cachedKey = apiKey;
  }
  return cachedClient;
}

async function analyzeWithGemini(intakeData, imageBase64, mimeType) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is not configured on the server.");
    err.statusCode = 503;
    throw err;
  }

  const ai = getGeminiClient(apiKey);
  const contextNote = `${GEMINI_PROMPT} Sector: ${intakeData.sector}, Platform: ${intakeData.platform}, Altitude: ${intakeData.altitudeM}m.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        inlineData: {
          mimeType,
          data: imageBase64
        }
      },
      contextNote
    ],
    config: {
      responseMimeType: "application/json"
    }
  });

  const text = response && typeof response.text === "string" ? response.text : "{}";
  const cleaned = text.replace(/^```json\s*|\s*```$/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch (_) {
    return {};
  }
}

async function runSixAgentPipeline(payload) {
  const intakeResult = runImageryIntakeAgent(payload);
  if (!intakeResult.ok) {
    return intakeResult;
  }

  const intake = intakeResult.data;
  const geminiParsed = intake.isSimulation
    ? null
    : await analyzeWithGemini(intake, payload.imageBase64, payload.mimeType);

  const vision = runComputerVisionAgent(intake, geminiParsed);
  const damage = runDamageAssessmentAgent(intake, vision, geminiParsed);
  const georef = runGeoreferencingAgent(intake, vision);
  const spatial = runSpatialIntelligenceAgent(intake, damage, georef);
  const response = runEmergencyResponseAgent(
    intake,
    vision,
    damage,
    spatial,
    geminiParsed && geminiParsed.priorities
  );

  return {
    ok: true,
    result: {
      meta: {
        platform: "GeoResQ AI",
        alignment: "ISRO DMSP",
        mode: intake.mode,
        isSimulation: intake.isSimulation,
        sector: intake.sector,
        sensor: intake.platform,
        gnss: intake.gnss,
        altitudeM: intake.altitudeM,
        focalLengthMm: intake.focalLengthMm,
        timestamp: intake.timestamp
      },
      agents: [
        { step: "01", name: "Imagery Intake", status: intake.validationStatus },
        { step: "02", name: "Computer Vision", status: `${vision.detections.length} Detections` },
        { step: "03", name: "Damage Assessment", status: damage.severity },
        { step: "04", name: "Georeferencing", status: `±${georef.uncertaintyM}m Est.` },
        { step: "05", name: "Spatial Intelligence", status: `${spatial.sectorRiskIndices.length} Sectors` },
        { step: "06", name: "Emergency Response", status: `${response.priorities.length} Actions` }
      ],
      summary: {
        people: vision.counts.people,
        vehicles: vision.counts.vehicles,
        buildings: vision.counts.buildings,
        severity: damage.severity,
        affectedAreaSqM: damage.affectedAreaSqM,
        georefErrorM: georef.uncertaintyM,
        targetErrorM: georef.targetMaxUncertaintyM
      },
      vision,
      damage,
      georef,
      spatial,
      response
    }
  };
}

module.exports = { runSixAgentPipeline };
