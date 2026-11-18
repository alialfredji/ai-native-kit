// FROZEN. Legacy v1 pricing helper kept for old clients.
// Do not edit. Protected by .claude/protected-paths.txt and CODEOWNERS.
export function legacyPrice(cents) {
  return Math.round(cents * 1.25);
}
