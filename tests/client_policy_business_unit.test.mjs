// Lender-placed miss (Hakiel 2026-12-23): xact_get_client_policy dropped the
// "Business Unit" line, so Raymond Garcia's and Narciso Degante's 12/15 events
// said "not stated in XA". Business Unit must come back as its own field.
//
// Run with: node --test tests/client_policy_business_unit.test.mjs   (after `npx tsc`)
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseClaimType } from "../dist/tools/xactanalysis.js";

// Trimmed from the real 12/23 Client/Policy raw_text (Samuel Luna, 0743MJ3).
const LUNA = `Claim Information
Type of Loss

Water (WATER)

Claim #

00300189507

CAT Code

Business Unit

Lender Placed Insurance

Date of Loss

Nov 22, 2026`;

// Nalleli Ambrosio Bazan (073ZF6Y): manufactured home, not lender placed.
const MH = `Type of Loss

Water (WATER)

Business Unit

Manufactured Housing

Date of Loss

Dec 1, 2026`;

// SLG/NARS shows a code-like unit.
const NARS = `Type of Loss

Other (OTHER)

Business Unit

NARS- 3 In Progress

Date of Loss

Dec 12, 2026`;

// Blank Business Unit: must not return the next label as the value.
const BLANK = `Type of Loss

Wind

Business Unit

Date of Loss

Dec 1, 2026`;

test("lender placed is read from Business Unit", () => {
  const r = parseClaimType(LUNA);
  assert.equal(r.business_unit, "Lender Placed Insurance");
  assert.equal(r.lender_placed, true);
  assert.equal(r.type_of_loss, "Water (WATER)");
});

test("manufactured housing is not lender placed", () => {
  const r = parseClaimType(MH);
  assert.equal(r.business_unit, "Manufactured Housing");
  assert.equal(r.lender_placed, false);
});

test("NARS code-like business unit is passed through", () => {
  const r = parseClaimType(NARS);
  assert.equal(r.business_unit, "NARS- 3 In Progress");
  assert.equal(r.lender_placed, false);
});

test("blank Business Unit returns null, not the next label", () => {
  const r = parseClaimType(BLANK);
  assert.equal(r.business_unit, null);
  assert.equal(r.lender_placed, false);
  assert.equal(r.type_of_loss, "Wind");
});

test("missing Business Unit section returns null", () => {
  const r = parseClaimType("Claim #\n\n123\n\nDate of Loss\n\nDec 1, 2026");
  assert.equal(r.business_unit, null);
  assert.equal(r.type_of_loss, null);
});
