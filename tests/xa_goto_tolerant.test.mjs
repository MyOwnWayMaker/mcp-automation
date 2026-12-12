import { test } from "node:test";
import assert from "node:assert/strict";
import { gotoTolerant, isInterruptedNavigation } from "../dist/tools/xactanalysis.js";

const INTERRUPT = new Error(
  'page.goto: Navigation to "https://www.xactanalysis.com/apps/xactanalysis/search.jsp" is interrupted by another navigation to "https://www.xactanalysis.com/apps/cxa/start.jsp"',
);

function fakePage(failures, err = INTERRUPT) {
  const calls = { goto: 0, wait: 0 };
  return {
    calls,
    async goto() { calls.goto++; if (calls.goto <= failures) throw err; },
    async waitForLoadState() { calls.wait++; },
  };
}

test("isInterruptedNavigation matches the 12/12 Railway error and nothing else", () => {
  assert.equal(isInterruptedNavigation(INTERRUPT), true);
  assert.equal(isInterruptedNavigation(new Error("net::ERR_TIMED_OUT")), false);
  assert.equal(isInterruptedNavigation(null), false);
});

test("gotoTolerant succeeds first try with one goto", async () => {
  const p = fakePage(0);
  await gotoTolerant(p, "u");
  assert.deepEqual(p.calls, { goto: 1, wait: 0 });
});

test("gotoTolerant waits out an interrupted navigation and retries", async () => {
  const p = fakePage(1);
  await gotoTolerant(p, "u");
  assert.deepEqual(p.calls, { goto: 2, wait: 1 });
});

test("gotoTolerant gives up after the retry budget", async () => {
  const p = fakePage(5);
  await assert.rejects(gotoTolerant(p, "u", 2), /interrupted by another navigation/);
  assert.equal(p.calls.goto, 3);
});

test("gotoTolerant does not retry other errors", async () => {
  const p = fakePage(1, new Error("session expired"));
  await assert.rejects(gotoTolerant(p, "u"), /session expired/);
  assert.equal(p.calls.goto, 1);
});
