export const candyTheme = 4;
export const themes = [
  ["Pulse", 0, "#060627", "#171338", "#39236a", "#52eeff", "#211463"],
  ["Sunset", 2500, "#1b0e22", "#3b203c", "#75416a", "#ffbd88", "#542036"],
  ["Glacier", 6000, "#061524", "#123753", "#2a5c85", "#84e5ff", "#174b67"],
  ["Orchid", 12000, "#110d25", "#2b2251", "#594690", "#e2b6ff", "#402c75"],
  ["Candy", null, "#240d32", "#542449", "#ba4775", "#ffda8f", "#872e60"],
  ["Spazio|Space", null, "#07041e", "#221856", "#7d67ea", "#b6a2ff", "#482689"],
  ["Oceano|Ocean", null, "#021825", "#063e55", "#1689ad", "#60ffe5", "#026e88"],
];
export const goals = [
  ["first", "Primo tris|First line", 1],
  ["chain", "Tre quadrati a punti di fila|Score three in a row", 3],
  ["multi", "Moltiplicatore ×4|Multiplier ×4", 4],
  ["expert", "Arriva a sette simboli|Reach seven symbols", 11],
  ["week", "Completa 7 sfide|Finish 7 challenges", 7],
  ["perfect", "Quadrato perfetto|Perfect square", 1],
];
export function progress() {
  return { worldVersion: 1, balance: 0, theme: 0, owned: [0], values: {} };
}
export function earn(state, g) {
  const r = g.result;
  if (!r || g.paid === g.n) return [];
  g.paid = g.n;
  const amount = r.normal ?? r.points;
  state.balance += amount;
  g.earned = (g.earned || 0) + amount;
  const v = state.values;
  const before = { ...v };
  v.first = Math.max(v.first || 0, r.matches.length);
  v.chain = Math.max(v.chain || 0, g.streak || 0);
  v.multi = Math.max(v.multi || 0, r.mult);
  v.expert = Math.max(v.expert || 0, g.n + Number(g.lives > 0 && !g.date));
  v.week = (v.week || 0) + Number(!!g.date && (g.n === g.limit || !g.lives));
  v.perfect = Math.max(v.perfect || 0, +r.perfect);
  const worlds = advanceWorld(state, r);
  return goals
    .filter(
      ([key, , target]) => (before[key] || 0) < target && v[key] >= target,
    )
    .map(([, name]) => name)
    .concat(worlds);
}
export function equip(state, index) {
  if (!Number.isInteger(index) || !themes[index]) return false;
  if (!state.owned.includes(index)) {
    const price = themes[index][1];
    if (price === null || state.balance < price) return false;
    state.balance -= price;
    state.owned.push(index);
  }
  state.preferredTheme = index;
  state.theme = index;
  return true;
}

// Earlier previews offered these two worlds for free.
export function migrateWorlds(state) {
  if (state.worldVersion === 1) return;
  state.owned = state.owned.filter(i => i <= candyTheme);
  if (state.theme > candyTheme) state.theme = state.owned.includes(candyTheme) ? candyTheme : 0;
  state.worldVersion = 1;
}

export function restoreTheme(state) {
  const preferred = state.preferredTheme ?? (state.theme < candyTheme ? state.theme : 0);
  state.theme = state.owned.includes(preferred) ? preferred : 0;
}

export function advanceWorld(state, result) {
  const full = result.perfect || [0,3,6].every(start =>
    result.matches.some(([a,b,c]) => a===start && b===start+1 && c===start+2));
  if (!full) return [];
  state.preferredTheme ??= state.theme < candyTheme ? state.theme : 0;
  const destination = candyTheme + Math.floor(Math.random() * 3);
  if (!state.owned.includes(destination)) state.owned.push(destination);
  state.theme = destination;
  return [["Candy!", "Spazio!|Space!", "Oceano!|Ocean!"][destination-candyTheme]];
}
