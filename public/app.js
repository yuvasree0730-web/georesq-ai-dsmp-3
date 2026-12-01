const dom = {
  banner: document.getElementById("banner"),
  kpiPeople: document.getElementById("kpiPeople"),
  kpiVehicles: document.getElementById("kpiVehicles"),
  kpiBuildings: document.getElementById("kpiBuildings"),
  kpiSeverity: document.getElementById("kpiSeverity"),
  kpiArea: document.getElementById("kpiArea"),
  kpiGeoref: document.getElementById("kpiGeoref"),
  pipelineGrid: document.getElementById("pipelineGrid"),
  objectBars: document.getElementById("objectBars"),
  sectorBars: document.getElementById("sectorBars"),
  damageBars: document.getElementById("damageBars"),
  canvas: document.getElementById("overlayCanvas"),
  gmapsLink: document.getElementById("gmapsLink"),
  spatialSummary: document.getElementById("spatialSummary"),
  temporalText: document.getElementById("temporalText"),
  prioritiesList: document.getElementById("prioritiesList"),
  recordsBody: document.getElementById("recordsBody"),
  sectorInput: document.getElementById("sectorInput"),
  platformInput: document.getElementById("platformInput"),
  latInput: document.getElementById("latInput"),
  lngInput: document.getElementById("lngInput"),
  altInput: document.getElementById("altInput"),
  focalInput: document.getElementById("focalInput"),
  imageFile: document.getElementById("imageFile")
};

let latestReport = null;
let mapInstance = null;
let mapLayerGroup = null;
let bgGradient = null;

function ensureMap() {
  if (typeof L === "undefined" || !document.getElementById("map")) return null;
  if (!mapInstance) {
    mapInstance = L.map("map", { preferCanvas: true }).setView([13.0067, 80.2565], 13);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(mapInstance);
    mapLayerGroup = L.layerGroup().addTo(mapInstance);
  }
  return mapInstance;
}

function renderPipeline(agents) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < agents.length; i += 1) {
    const a = agents[i];
    const div = document.createElement("div");
    div.className = "agent-step";

    const stepSpan = document.createElement("span");
    stepSpan.textContent = a.step;

    const nameStrong = document.createElement("strong");
    nameStrong.textContent = a.name;

    const statusSmall = document.createElement("small");
    statusSmall.textContent = a.status;

    div.append(stepSpan, nameStrong, statusSmall);
    frag.appendChild(div);
  }
  dom.pipelineGrid.replaceChildren(frag);
}

function renderBars(container, title, items) {
  let maxVal = 1;
  for (let i = 0; i < items.length; i += 1) {
    if (items[i].value > maxVal) maxVal = items[i].value;
  }

  const frag = document.createDocumentFragment();
  const heading = document.createElement("h3");
  heading.textContent = title;
  frag.appendChild(heading);

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const pct = Math.max(4, Math.min(100, Math.round((item.value / maxVal) * 100)));

    const row = document.createElement("div");
    row.className = "bar-row";

    const labelDiv = document.createElement("div");
    labelDiv.className = "bar-label";

    const nameSpan = document.createElement("span");
    nameSpan.textContent = item.label;

    const valStrong = document.createElement("strong");
    valStrong.textContent = item.display;

    labelDiv.append(nameSpan, valStrong);

    const track = document.createElement("div");
    track.className = "bar-track";

    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${pct}%`;

    track.appendChild(fill);
    row.append(labelDiv, track);
    frag.appendChild(row);
  }

  container.replaceChildren(frag);
}

function drawOverlay(report) {
  const ctx = dom.canvas.getContext("2d");
  if (!ctx) return;

  if (!bgGradient) {
    bgGradient = ctx.createLinearGradient(0, 0, 0, dom.canvas.height);
    bgGradient.addColorStop(0, "#19375a");
    bgGradient.addColorStop(0.62, "#24527a");
    bgGradient.addColorStop(0.62, "#0d5c8c");
    bgGradient.addColorStop(1, "#083d5e");
  }

  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, dom.canvas.width, dom.canvas.height);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText(
    report.meta.isSimulation
      ? "SAMPLE TELEMETRY FRAME (SIMULATION MODE)"
      : `LIVE FRAME • ${report.meta.sector}`,
    16,
    24
  );

  const records = (report.georef && report.georef.records) || [];
  ctx.font = "bold 11px sans-serif";
  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    const [ymin, xmin, ymax, xmax] = rec.bbox;
    const x = (xmin * 0.001) * dom.canvas.width;
    const y = (ymin * 0.001) * dom.canvas.height;
    const w = Math.max(20, ((xmax - xmin) * 0.001) * dom.canvas.width);
    const h = Math.max(18, ((ymax - ymin) * 0.001) * dom.canvas.height);

    const color = rec.label === "building" ? "#ff6b6b" : rec.label === "vehicle" ? "#4dabf7" : "#ffd43b";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = color;
    ctx.fillText(`${rec.label.toUpperCase()} ${Math.round(rec.confidence * 100)}%`, x + 2, Math.max(14, y - 4));
  }
}

function renderMap(report) {
  const { lat, lng } = report.meta.gnss;
  dom.gmapsLink.href = `https://www.google.com/maps?q=${encodeURIComponent(lat)},${encodeURIComponent(lng)}`;
  dom.spatialSummary.textContent = report.spatial.roadAccessStatus;

  const map = ensureMap();
  if (!map || !mapLayerGroup) return;

  mapLayerGroup.clearLayers();
  map.setView([lat, lng], 14, { animate: false });

  L.circle([lat, lng], {
    radius: 320,
    color: "#d62828",
    fillColor: "#e63946",
    fillOpacity: 0.25
  }).addTo(mapLayerGroup);

  const records = (report.georef && report.georef.records) || [];
  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    L.circleMarker([rec.estimatedLat, rec.estimatedLng], {
      radius: 6,
      color: "#144d8a",
      fillColor: "#339af0",
      fillOpacity: 0.9
    })
      .bindPopup(`${rec.id} • ${rec.label} (${Math.round(rec.confidence * 100)}%)`)
      .addTo(mapLayerGroup);
  }
}

function renderPriorities(priorities) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < priorities.length; i += 1) {
    const p = priorities[i];
    const card = document.createElement("div");
    card.className = "priority-card";

    const title = document.createElement("strong");
    title.textContent = `${p.code} — ${p.level} — ${p.zone}`;

    const actLine = document.createElement("div");
    const actStrong = document.createElement("strong");
    actStrong.textContent = "Action: ";
    actLine.append(actStrong, document.createTextNode(p.action));

    const ratLine = document.createElement("div");
    const ratStrong = document.createElement("strong");
    ratStrong.textContent = "Explainable Rationale: ";
    ratLine.append(ratStrong, document.createTextNode(p.rationale));

    card.append(title, actLine, ratLine);
    frag.appendChild(card);
  }
  dom.prioritiesList.replaceChildren(frag);
}

function renderRecords(rows) {
  if (!rows.length) {
    dom.recordsBody.innerHTML = '<tr><td colspan="7" class="empty-cell">No detection records.</td></tr>';
    return;
  }

  const frag = document.createDocumentFragment();
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    const tr = document.createElement("tr");

    const cells = [
      r.id,
      r.label,
      `${Math.round(r.confidence * 100)}%`,
      `[${r.bbox.join(", ")}]`,
      `${r.estimatedLat}, ${r.estimatedLng}`,
      `±${r.uncertaintyM}m`,
      r.timestamp
    ];

    for (let j = 0; j < cells.length; j += 1) {
      const td = document.createElement("td");
      td.textContent = cells[j];
      tr.appendChild(td);
    }
    frag.appendChild(tr);
  }
  dom.recordsBody.replaceChildren(frag);
}

function renderReport(report) {
  latestReport = report;

  if (report.meta.isSimulation) {
    dom.banner.textContent =
      "SAMPLE SIMULATION DATA — Synthetic telemetry run for 6-agent demonstration. Upload real imagery with a configured Gemini API key for live inference.";
  } else {
    dom.banner.textContent =
      `LIVE ASSESSMENT — Analyzed ${report.meta.sector} via 6-agent pipeline.`;
  }

  dom.kpiPeople.textContent = String(report.summary.people);
  dom.kpiVehicles.textContent = String(report.summary.vehicles);
  dom.kpiBuildings.textContent = String(report.summary.buildings);
  dom.kpiSeverity.textContent = report.summary.severity;
  dom.kpiArea.textContent = `Affected Area: ${report.summary.affectedAreaSqM} m²`;
  dom.kpiGeoref.textContent = `±${report.summary.georefErrorM}m`;

  renderPipeline(report.agents || []);
  drawOverlay(report);

  renderBars(dom.objectBars, "Detected Object Distribution", [
    { label: "People Detected", value: report.summary.people, display: String(report.summary.people) },
    { label: "Vehicles Detected", value: report.summary.vehicles, display: String(report.summary.vehicles) },
    { label: "Buildings Assessed", value: report.summary.buildings, display: String(report.summary.buildings) }
  ]);

  const sectors = (report.spatial && report.spatial.sectorRiskIndices) || [];
  renderBars(
    dom.sectorBars,
    "Sector Risk Index (0–100)",
    sectors.map((s) => ({ label: s.sector, value: s.score, display: `${s.score}/100` }))
  );

  const bd = report.damage.breakdownPct;
  renderBars(dom.damageBars, "Structural Damage Breakdown (%)", [
    { label: "Severe / Inundated", value: bd.severeInundated, display: `${bd.severeInundated}%` },
    { label: "Moderate Damage", value: bd.moderateDamage, display: `${bd.moderateDamage}%` },
    { label: "Intact Structures", value: bd.intactStructures, display: `${bd.intactStructures}%` }
  ]);

  renderMap(report);

  dom.temporalText.textContent = report.damage.temporalSummary;
  renderPriorities((report.response && report.response.priorities) || []);
  renderRecords((report.georef && report.georef.records) || []);
}

async function runAssessment(bodyPayload) {
  const res = await fetch("/api/assess", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bodyPayload)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Assessment request failed.");
  }
  renderReport(data);
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function collectTelemetry(isSimulation) {
  return {
    isSimulation,
    sector: dom.sectorInput.value,
    platform: dom.platformInput.value,
    lat: Number(dom.latInput.value),
    lng: Number(dom.lngInput.value),
    altitudeM: Number(dom.altInput.value),
    focalLengthMm: Number(dom.focalInput.value)
  };
}

function downloadBlob(content, mimeType, filename) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

document.addEventListener("DOMContentLoaded", () => {
  ensureMap();

  document.getElementById("runSampleBtn").addEventListener("click", async () => {
    try {
      await runAssessment(collectTelemetry(true));
    } catch (err) {
      dom.banner.textContent = err.message;
    }
  });

  document.getElementById("assessForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const file = dom.imageFile.files && dom.imageFile.files[0];
      if (!file) {
        dom.banner.textContent = "Please select a JPG, PNG, or WEBP image first.";
        return;
      }
      const imageBase64 = await fileToBase64(file);
      await runAssessment({
        ...collectTelemetry(false),
        imageBase64,
        mimeType: file.type
      });
    } catch (err) {
      dom.banner.textContent = err.message;
    }
  });

  document.getElementById("downloadPngBtn").addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = "georesq-annotated-overlay.png";
    a.href = dom.canvas.toDataURL("image/png");
    a.click();
  });

  document.getElementById("exportGeoJsonBtn").addEventListener("click", () => {
    if (!latestReport) return;
    const rows = (latestReport.georef && latestReport.georef.records) || [];
    const features = new Array(rows.length);
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      features[i] = {
        type: "Feature",
        geometry: { type: "Point", coordinates: [r.estimatedLng, r.estimatedLat] },
        properties: {
          id: r.id,
          class: r.label,
          confidence: r.confidence,
          uncertaintyM: r.uncertaintyM,
          timestamp: r.timestamp
        }
      };
    }
    downloadBlob(JSON.stringify({ type: "FeatureCollection", features }, null, 2), "application/geo+json", "georesq-detections.geojson");
  });

  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    if (!latestReport) return;
    const rows = (latestReport.georef && latestReport.georef.records) || [];
    const lines = new Array(rows.length + 1);
    lines[0] = "id,class,confidence,lat,lng,uncertainty_m,timestamp";
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      lines[i + 1] = `${r.id},${r.label},${r.confidence},${r.estimatedLat},${r.estimatedLng},${r.uncertaintyM},${r.timestamp}`;
    }
    downloadBlob(lines.join("\n"), "text/csv", "georesq-detections.csv");
  });
});
