const VALID_LABELS = Object.freeze(["person", "vehicle", "building"]);

const SIMULATION_VISION = Object.freeze({
  mode: "SIMULATION",
  detections: Object.freeze([
    Object.freeze({ id: "DET-001", label: "building", confidence: 0.95, bbox: Object.freeze([160, 120, 450, 410]) }),
    Object.freeze({ id: "DET-002", label: "building", confidence: 0.91, bbox: Object.freeze([190, 560, 480, 860]) }),
    Object.freeze({ id: "DET-003", label: "vehicle", confidence: 0.89, bbox: Object.freeze([575, 300, 690, 465]) }),
    Object.freeze({ id: "DET-004", label: "person", confidence: 0.88, bbox: Object.freeze([635, 600, 745, 665]) }),
    Object.freeze({ id: "DET-005", label: "person", confidence: 0.85, bbox: Object.freeze([655, 665, 760, 748]) })
  ]),
  counts: Object.freeze({ people: 2, vehicles: 1, buildings: 2 })
});

function runComputerVisionAgent(intake, geminiResult) {
  if (intake.isSimulation) {
    return SIMULATION_VISION;
  }

  const rawDetections = Array.isArray(geminiResult && geminiResult.detections)
    ? geminiResult.detections
    : [];
  const limit = Math.min(25, rawDetections.length);
  const normalized = new Array(limit);
  let people = 0;
  let vehicles = 0;
  let buildings = 0;

  for (let i = 0; i < limit; i += 1) {
    const item = rawDetections[i] && typeof rawDetections[i] === "object" ? rawDetections[i] : {};
    const rawLabel = typeof item.label === "string" ? item.label.toLowerCase() : "building";
    const cls = VALID_LABELS.includes(rawLabel) ? rawLabel : "building";

    if (cls === "person") people += 1;
    else if (cls === "vehicle") vehicles += 1;
    else buildings += 1;

    const rawConf = Number(item.confidence);
    const conf = Number.isFinite(rawConf) ? Math.max(0.01, Math.min(0.99, Number(rawConf.toFixed(2)))) : 0.75;

    const rawBox = Array.isArray(item.bbox) && item.bbox.length === 4 ? item.bbox : [200, 200, 600, 600];
    const bbox = [
      Math.max(0, Math.min(1000, Math.round(Number.isFinite(Number(rawBox[0])) ? Number(rawBox[0]) : 200))),
      Math.max(0, Math.min(1000, Math.round(Number.isFinite(Number(rawBox[1])) ? Number(rawBox[1]) : 200))),
      Math.max(0, Math.min(1000, Math.round(Number.isFinite(Number(rawBox[2])) ? Number(rawBox[2]) : 600))),
      Math.max(0, Math.min(1000, Math.round(Number.isFinite(Number(rawBox[3])) ? Number(rawBox[3]) : 600)))
    ];

    normalized[i] = {
      id: `DET-${String(i + 1).padStart(3, "0")}`,
      label: cls,
      confidence: conf,
      bbox
    };
  }

  return {
    mode: "LIVE_GEMINI",
    detections: normalized,
    counts: { people, vehicles, buildings }
  };
}

module.exports = { runComputerVisionAgent };
