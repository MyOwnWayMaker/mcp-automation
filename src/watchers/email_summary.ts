/**
 * One-line "what is this email about" for claims ntfy alerts (12/12 ask:
 * every dino-claims-alerts-fpx push says what the email is about, not just
 * the category). Deterministic: Railway has no LLM key, and the alert must
 * never depend on one.
 */

const MAX = 160;

/**
 * Hakiel 12/12/2026: phone pushes only for system alerts. The claims-email
 * workflow pushes ([NEW]/[STATUS]/[CORRECTION]/[SUPP]/[REINSP]/[MISSED]) are
 * off unless CLAIM_MONITOR_WORKFLOW_PUSHES=on; Claude chat reports them instead.
 */
export function workflowPushesOn(env: Record<string, string | undefined> = process.env): boolean {
  return String(env.CLAIM_MONITOR_WORKFLOW_PUSHES || "").toLowerCase() === "on";
}

function clean(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#160;|&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function clip(s: string, n = MAX): string {
  return s.length <= n ? s : s.slice(0, n - 3).trimEnd() + "...";
}

const BOILERPLATE = [
  /^(hi|hello|hey|good (morning|afternoon|evening)|dear)\b[^.!?]*[,.!]?$/i,
  /^this (is an automated|email was sent)/i,
  /^(do not|please do not) reply/i,
  /^an assignment note was added$/i,
  /^-{3,}$/,
];

function firstMeaningfulSentence(body: string): string {
  const text = clean(body).replace(
    /^(hi|hello|hey|dear|good (morning|afternoon|evening))\b[^,.!?]{0,40}[,!]\s*/i,
    "",
  );
  const parts = text.split(/(?<=[.!?])\s+/);
  for (const p of parts) {
    const t = p.trim();
    if (t.length < 12) continue;
    if (BOILERPLATE.some((re) => re.test(t))) continue;
    return clip(t);
  }
  return clip(text);
}

export function oneLineSummary(subject: string, body: string): string {
  const subj = (subject || "").trim();
  const raw = body || "";

  // XactAnalysis: note added
  if (/assignment note has been added/i.test(subj)) {
    const claim = raw.match(/Claim #:\s*(?:<\/b>)?\s*([A-Z0-9-]+)/i)?.[1] ?? subj.match(/([A-Z0-9-]{6,})\s*$/)?.[1] ?? "";
    const note = raw.match(/Note:\s*(?:<\/b>)?\s*(?:<br\s*\/?>)*([\s\S]*?)(?:To view the detailed|<br\s*\/?>\s*<br\s*\/?>\s*<br|$)/i)?.[1] ?? "";
    const n = clean(note);
    return clip(`XA note${claim ? ` on ${claim}` : ""}: ${n || "(open XA to read it)"}`);
  }

  // XactAnalysis: status change (QA Rejected, Client Rejected, Approved...)
  const status = subj.match(/The (.+?) Assignment Status Has Been Updated/i)?.[1];
  if (status) {
    const claim = raw.match(/Claim #:\s*(?:<\/b>)?\s*([A-Z0-9-]+)/i)?.[1] ?? "";
    return clip(`XA status now ${status}${claim ? ` on ${claim}` : ""}`);
  }

  // CNC assignment
  const cnc = subj.match(/Claim Assignment CID\s*-\s*(\d+)\s*Insured\s*-\s*(.+)$/i);
  if (cnc) return clip(`New CNC assignment: ${cnc[2].trim()} (CID ${cnc[1]})`);

  // Provencher and similar "<file#> New Loss Assignment Information - NAME"
  const prov = subj.match(/^(\S+)\s+New Loss Assignment Information\s*-\s*(.+)$/i);
  if (prov) return clip(`New assignment: ${prov[2].trim()} (file ${prov[1]})`);

  if (/new (claim )?assignment/i.test(subj)) return clip(`New assignment: ${subj}`);

  return firstMeaningfulSentence(raw) || clip(subj);
}
