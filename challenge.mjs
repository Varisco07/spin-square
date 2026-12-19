export function invite(seed, score) {
  return "SS1-" + seed.toString(36).toUpperCase() + (score == null ? "" : "-" + score);
}
export function parseInvite(input) {
  const match = /^(?:https?:\/\/[^\s#]+#)?SS1-([0-9a-z]{1,7})(?:-(\d{1,8}))?$/i.exec(input.trim());
  if (!match) return null;
  const seed = parseInt(match[1],36);
  return seed <= 0xffffffff ? {seed, target: match[2] == null ? null : Number(match[2])} : null;
}
