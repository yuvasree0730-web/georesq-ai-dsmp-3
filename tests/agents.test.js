const test = require("node:test");
const assert = require("node:assert/strict");
const { runSixAgentPipeline } = require("../agents/orchestrator");

test("Sample simulation runs all 6 agents cleanly", async () => {
  const res = await runSixAgentPipeline({ isSimulation: true });
  assert.equal(res.ok, true);
  assert.equal(res.result.agents.length, 6);
  assert.equal(res.result.meta.isSimulation, true);
  assert.ok(res.result.summary.georefErrorM <= 10);
});

test("Live mode without image rejects with 400", async () => {
  const res = await runSixAgentPipeline({ isSimulation: false });
  assert.equal(res.ok, false);
  assert.equal(res.status, 400);
});

test("Invalid MIME type rejects with 415", async () => {
  const res = await runSixAgentPipeline({
    isSimulation: false,
    imageBase64: "aGVsbG8=",
    mimeType: "image/gif"
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 415);
});
