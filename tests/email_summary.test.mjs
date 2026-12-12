import { test } from "node:test";
import assert from "node:assert/strict";
import { oneLineSummary, workflowPushesOn } from "../dist/watchers/email_summary.js";

test("claims-email workflow pushes are off by default (Hakiel 12/12)", () => {
  assert.equal(workflowPushesOn({}), false);
  assert.equal(workflowPushesOn({ CLAIM_MONITOR_WORKFLOW_PUSHES: "off" }), false);
  assert.equal(workflowPushesOn({ CLAIM_MONITOR_WORKFLOW_PUSHES: "on" }), true);
  assert.equal(workflowPushesOn({ CLAIM_MONITOR_WORKFLOW_PUSHES: "ON" }), true);
});

test("XA note email -> claim number and the note text", () => {
  const body =
    '<h3>An assignment note was added</h3>------------------------------------------<br />' +
    "<b>Claim #:</b> 0845901065<br /><b>Note:</b><br />Thank you so much for elaborating on the inspection findings. I really appreciate the insight and professional response.&#160;<br /><br /><br />" +
    "To view the detailed information click on the following link:<br />";
  const s = oneLineSummary("An Assignment Note Has Been Added in XactAnalysis 0845901065", body);
  assert.match(s, /^XA note on 0845901065: Thank you so much for elaborating/);
  assert.ok(s.length <= 160);
  assert.doesNotMatch(s, /To view/);
});

test("XA status email -> status and claim", () => {
  const s = oneLineSummary(
    "The QA Rejected Assignment Status Has Been Updated on XactAnalysis",
    "<b>Claim #:</b> 00300181636<br />",
  );
  assert.equal(s, "XA status now QA Rejected on 00300181636");
});

test("CNC assignment subject -> insured and CID", () => {
  assert.equal(
    oneLineSummary("Notification of Claim Assignment CID - 309970 Insured - DEANDA", ""),
    "New CNC assignment: DEANDA (CID 309970)",
  );
});

test("Provencher assignment subject -> insured and file number", () => {
  assert.equal(
    oneLineSummary("044306-LC New Loss Assignment Information -  PACIFIC GLENOAKS INVESTMENT LLC", ""),
    "New assignment: PACIFIC GLENOAKS INVESTMENT LLC (file 044306-LC)",
  );
});

test("generic email -> first meaningful sentence, greeting skipped", () => {
  const s = oneLineSummary(
    "Re: 12-1226000235",
    "<p>Hi Hakiel,</p><p>Please upload the remaining photos for the garage by Monday. Thanks!</p>",
  );
  assert.equal(s, "Please upload the remaining photos for the garage by Monday.");
});

test("long text is clipped to one line", () => {
  const s = oneLineSummary("x", "A".repeat(400) + ".");
  assert.ok(s.length <= 160 && s.endsWith("..."));
});

test("empty body falls back to the subject", () => {
  assert.equal(oneLineSummary("Policy question", ""), "Policy question");
});
