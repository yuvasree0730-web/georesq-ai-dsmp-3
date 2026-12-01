const SIMULATION_SPATIAL = Object.freeze({
  roadAccessStatus:
    "Road Access: BLOCKED (East-West Connector submerged > 0.7m) | Isolated Zones: Sector B low-lying cluster (~165 residents)",
  sectorRiskIndices: Object.freeze([
    Object.freeze({ sector: "Sector A (North)", score: 64 }),
    Object.freeze({ sector: "Sector B (Core)", score: 94 }),
    Object.freeze({ sector: "Sector C (East)", score: 78 }),
    Object.freeze({ sector: "Sector D (Bridge)", score: 85 })
  ]),
  facilities: Object.freeze([
    Object.freeze({ name: "District General Hospital", distanceKm: 2.4, status: "Operational" }),
    Object.freeze({ name: "Municipal Relief Shelter", distanceKm: 1.2, status: "Active" })
  ])
});

function runSpatialIntelligenceAgent(intake, damage, georef) {
  if (intake.isSimulation) {
    return SIMULATION_SPATIAL;
  }

  const baseRisk = damage.severity === "CRITICAL" ? 88 : damage.severity === "HIGH" ? 76 : 58;
  const boost = Math.min(10, georef.records.length * 2);

  return {
    roadAccessStatus:
      damage.severity === "CRITICAL" || damage.severity === "HIGH"
        ? "Road Access: PARTIALLY SEVERED near low-lying junctions | Verify alternate arterial corridors"
        : "Road Access: MONITORED | Primary approach routes remain passable with caution",
    sectorRiskIndices: [
      { sector: "Sector A (North)", score: Math.min(99, baseRisk - 12) },
      { sector: "Sector B (Core)", score: Math.min(99, baseRisk + boost) },
      { sector: "Sector C (East)", score: Math.min(99, baseRisk - 4) },
      { sector: "Sector D (Bridge)", score: Math.min(99, baseRisk + 3) }
    ],
    facilities: [
      { name: "Nearest District Hospital", distanceKm: 2.8, status: "Check Routing" },
      { name: "Designated Relief Hub", distanceKm: 1.5, status: "Standby" }
    ]
  };
}

module.exports = { runSpatialIntelligenceAgent };
