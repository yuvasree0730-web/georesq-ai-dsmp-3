# GeoResQ AI (ISRO DMSP Aligned)

An Agentic Disaster Assessment and Emergency Response Intelligence Platform built for the PromptWars x TechSpark Hackathon, powered by Google Gemini and orchestrated via a modular 6-agent Node.js/Express backend.

## Problem Statement & ISRO DMSP Alignment
During floods, cyclones, and earthquakes, disaster response teams need rapid, verifiable situational intelligence from aerial and satellite imagery without risking unverified coordinates or opaque AI recommendations. GeoResQ AI aligns with ISRO's Disaster Management Support Programme (DMSP) by standardizing telemetry intake, object detection, damage estimation, uncertainty-bounded georeferencing (`<= 10m` target), spatial risk scoring, and explainable emergency dispatch into a single deterministic pipeline.

## 6-Agent Architecture
1. **Imagery Intake Agent** (`agents/intakeAgent.js`): Validates incoming media and sensor telemetry, enforces size/MIME bounds, and strictly separates simulated inputs from live/user-supplied data.
2. **Computer Vision Agent** (`agents/visionAgent.js`): Detects people, vehicles, and buildings with normalized bounding boxes `[ymin, xmin, ymax, xmax]` and confidence scores.
3. **Damage Assessment Agent** (`agents/damageAgent.js`): Estimates severity levels, affected area in square meters, and multi-temporal infrastructure/inundation context.
4. **Georeferencing Agent** (`agents/georefAgent.js`): Projects detections using GNSS coordinates, altitude, and camera focal length with honest positional uncertainty estimates (`<= 10m` target) without fabricating ground-truth GPS.
5. **Spatial Intelligence Agent** (`agents/spatialAgent.js`): Evaluates road accessibility, nearby hospitals/shelters, sector risk indices, and isolated clusters.
6. **Emergency Response Agent** (`agents/responseAgent.js`): Ranks actionable rescue and medical deployments with explainable rationales.

## Security & Efficiency
- Secrets are loaded strictly from `process.env.GEMINI_API_KEY` and never logged or hardcoded.
- Strict payload validation, `8mb` request body limit, safe external link attributes, and generic `500` error responses prevent internal leakage.
- Lazy SDK loading, cached Gemini client instances, and batch DOM rendering keep serverless execution fast and reliable.

## Quick Start
```bash
npm install
GEMINI_API_KEY=your_key_here npm start
npm test
```
