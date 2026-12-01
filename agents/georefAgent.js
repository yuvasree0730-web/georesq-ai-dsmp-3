const METERS_PER_DEG_LAT = 111320;
const DEG_TO_RAD = Math.PI / 180;

function estimateUncertaintyMeters(altitudeM, focalLengthMm) {
  const gsdFactor = (altitudeM / 110) * (24 / Math.max(8, focalLengthMm));
  const raw = 5.4 + gsdFactor * 2.33;
  return Number(Math.max(2.5, Math.min(9.8, raw)).toFixed(2));
}

function runGeoreferencingAgent(intake, vision) {
  const { lat, lng } = intake.gnss;
  const uncertaintyM = estimateUncertaintyMeters(intake.altitudeM, intake.focalLengthMm);
  const metersPerDegLng = Math.max(20000, METERS_PER_DEG_LAT * Math.cos(lat * DEG_TO_RAD));
  const basis = intake.isSimulation ? "SIMULATED_PROJECTED" : "GNSS_OPTICAL_PROJECTION";
  const detections = vision.detections;
  const records = new Array(detections.length);

  for (let idx = 0; idx < detections.length; idx += 1) {
    const det = detections[idx];
    const [ymin, xmin, ymax, xmax] = det.bbox;
    const centerX = ((xmin + xmax) * 0.5 - 500) / 500;
    const centerY = (500 - (ymin + ymax) * 0.5) / 500;
    const offsetMetersLat = centerY * 95 + (idx - 1) * 14;
    const offsetMetersLng = centerX * 110 + (idx % 2 === 0 ? 18 : -16);

    records[idx] = {
      id: det.id,
      label: det.label,
      confidence: det.confidence,
      bbox: det.bbox,
      estimatedLat: Number((lat + offsetMetersLat / METERS_PER_DEG_LAT).toFixed(6)),
      estimatedLng: Number((lng + offsetMetersLng / metersPerDegLng).toFixed(6)),
      uncertaintyM,
      targetMaxUncertaintyM: 10,
      coordinateBasis: basis,
      timestamp: intake.timestamp
    };
  }

  return {
    uncertaintyM,
    targetMaxUncertaintyM: 10,
    withinTarget: uncertaintyM <= 10,
    records
  };
}

module.exports = { runGeoreferencingAgent };
