function cleanField(val, maxLen, fallback) {
  if (typeof val !== "string") return fallback;
  const cleaned = val.replace(/[<>]/g, "").trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

function runEmergencyResponseAgent(intake, vision, damage, spatial, geminiPriorities) {
  if (Array.isArray(geminiPriorities) && geminiPriorities.length > 0) {
    const count = Math.min(4, geminiPriorities.length);
    const list = new Array(count);
    for (let idx = 0; idx < count; idx += 1) {
      const p = geminiPriorities[idx] && typeof geminiPriorities[idx] === "object" ? geminiPriorities[idx] : {};
      list[idx] = {
        code: cleanField(p.code, 12, `P${idx + 1}`),
        level: cleanField(p.level, 24, idx === 0 ? "IMMEDIATE" : "HIGH"),
        zone: cleanField(p.zone, 120, intake.sector),
        action: cleanField(p.action, 220, "Dispatch rapid assessment and rescue team"),
        rationale: cleanField(p.rationale, 320, "Generated from multimodal disaster assessment context.")
      };
    }
    return { priorities: list };
  }

  return {
    priorities: [
      {
        code: "P1",
        level: "IMMEDIATE",
        zone: "Sector B Submerged Residential Pocket",
        action: "Deploy 2 NDRF Inflatable Rescue Boats + 1 Swift-Water Medical Unit",
        rationale: `Computer Vision identified ${vision.counts.people} person detection(s) and ${vision.counts.buildings} building detection(s) under ${damage.severity} severity while Spatial Intelligence flagged access constraints.`
      },
      {
        code: "P2",
        level: "HIGH",
        zone: "North Approach Corridor & Relief Link",
        action: "Establish UAV Telemetry Relay & Open Alternate Evacuation Route",
        rationale: `${spatial.roadAccessStatus}. Preserves medical and shelter access (${spatial.facilities[0].name} at ${spatial.facilities[0].distanceKm} km).`
      }
    ]
  };
}

module.exports = { runEmergencyResponseAgent };
