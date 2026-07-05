import fs from 'node:fs';

// Value-based recommendation: best available from the board, adjusted for
// roster construction. This is a floor, not the ceiling — Claude overrides it
// live with context (runs, tier cliffs, bye stacking) and logs every override
// to memory/ so the heuristics improve after each mock.

const RANKINGS_PATH = new URL('../data/rankings.csv', import.meta.url).pathname;

export function loadBoard() {
  const [header, ...rows] = fs.readFileSync(RANKINGS_PATH, 'utf8').trim().split('\n');
  const cols = header.split(',');
  return rows.map((r) => Object.fromEntries(r.split(',').map((v, i) => [cols[i], v.trim()])));
}

// roster: array of {pos}, slots: league roster requirements.
export function recommend(board, draftedNames, roster, slots, round) {
  const taken = new Set(draftedNames.map((n) => n.toLowerCase()));
  const have = (pos) => roster.filter((p) => p.pos === pos).length;

  const need = (pos) => {
    if (pos === 'K' || pos === 'DST') return round >= slots.totalRounds - 2 && have(pos) < 1;
    const caps = { QB: slots.superflex ? 3 : 2, TE: 2, RB: 7, WR: 7 };
    return have(pos) < (caps[pos] ?? 2);
  };

  const available = board.filter((p) => !taken.has(p.player.toLowerCase()));
  const picks = available.filter((p) => need(p.pos));
  return { best: picks[0] ?? available[0], alternatives: picks.slice(1, 6) };
}
