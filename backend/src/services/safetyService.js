const CRISIS_PATTERNS = [
  /\bsuicid(e|al)\b/i,
  /\bkill\s*myself\b/i,
  /\bend\s*my\s*life\b/i,
  /\bself[\s-]*harm\b/i,
  /\bwant\s*to\s*die\b/i,
  /\bhurt\s*myself\b/i,
  /\bno\s*reason\s*to\s*live\b/i,
];

export function detectCrisis(text = '') {
  return CRISIS_PATTERNS.some((pattern) => pattern.test(String(text)));
}
