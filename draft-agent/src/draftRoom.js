import { DRAFT_ROOM as S } from './selectors.js';

// Read everything decision-relevant from the draft room in one pass.
export async function readState(page) {
  const grab = async (sel) =>
    (await page.locator(sel).allInnerTexts().catch(() => [])).map((t) => t.trim()).filter(Boolean);

  return {
    clock: (await grab(S.clock))[0] ?? null,
    onTheClock: (await grab(S.onTheClockTeam))[0] ?? null,
    myTurn: await page.locator(S.myTurnMarker).first().isVisible().catch(() => false),
    picks: await grab(S.pickHistory),
    myRoster: await grab(S.myRoster),
  };
}

// Search for a player and click Draft. Throws if anything is ambiguous —
// during a live draft Claude handles the fallback, we never guess-click.
export async function draftPlayer(page, playerName) {
  const search = page.locator(S.playerSearch).first();
  await search.fill(playerName);
  await page.waitForTimeout(600);

  const row = page.locator(S.playerRows).filter({ hasText: playerName }).first();
  if (!(await row.isVisible())) throw new Error(`Player row not found: ${playerName}`);

  await row.locator(S.draftButton).first().click();

  const confirm = page.locator(S.confirmButton).first();
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  return true;
}

// Queue is the safety net: if the browser dies, NFL autodraft takes the queue
// first. Keep the queue loaded with the next ~5 intended picks at all times.
export async function queuePlayer(page, playerName) {
  const search = page.locator(S.playerSearch).first();
  await search.fill(playerName);
  await page.waitForTimeout(600);
  const row = page.locator(S.playerRows).filter({ hasText: playerName }).first();
  await row.locator(S.queueButton).first().click();
}
