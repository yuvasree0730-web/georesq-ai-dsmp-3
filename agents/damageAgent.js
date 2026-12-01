const VALID_SEVERITIES = Object.freeze(["LOW", "MODERATE", "HIGH", "CRITICAL"]);

const SIMULATION_DAMAGE = Object.freeze({
  severity: "CRITICAL",
  affectedAreaSqM: 21400,
  breakdownPct: Object.freeze({
    severeInundated: 38,
    moderateDamage: 34,
    intactStructures: 28
  }),
  temporalSummary:
    "Multi-Temporal & Infrastructure Summary: Water inundation depth +1.2m above baseline dry-season satellite pass; 2 residential structures partially submerged; East-West arterial road severed."
});

function runDamageAssessmentAgent(intake, vision, geminiResult) {
  if (intake.isSimulation) {
    return SIMULATION_DAMAGE;
  }

  const rawSeverity = geminiResult && typeof geminiResult.severity === "string"
    ? geminiResult.severity.toUpperCase()
    : "MODERATE";
  const severity = VALID_SEVERITIES.includes(rawSeverity) ? rawSeverity : "MODERATE";

  const rawArea = Number(geminiResult && geminiResult.affectedAreaSqM);
  const affectedAreaSqM = Number.isFinite(rawArea) && rawArea > 0
    ? Math.round(rawArea)
    : Math.max(1200, vision.detections.length * 2400);

  const severe = severity === "CRITICAL" ? 40 : severity === "HIGH" ? 30 : 18;
  const moderate = severity === "CRITICAL" ? 35 : severity === "HIGH" ? 35 : 32;
  const intact = Math.max(10, 100 - severe - moderate);

  const rawSummary = geminiResult && typeof geminiResult.temporalSummary === "string"
    ? geminiResult.temporalSummary.replace(/[<>]/g, "").trim().slice(0, 400)
    : "";

  return {
    severity,
    affectedAreaSqM,
    breakdownPct: {
      severeInundated: severe,
      moderateDamage: moderate,
      intactStructures: intact
    },
    temporalSummary:
      rawSummary ||
      `Assessment completed for ${intake.sector} with ${vision.detections.length} detected targets and severity ${severity}.`
  };
}

module.exports = { runDamageAssessmentAgent };
