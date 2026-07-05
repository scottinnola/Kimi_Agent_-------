# Draft Agent Learnings

Persistent memory across sessions. Two sections: **Automation** (selectors,
timing, login quirks) and **Strategy** (what won/lost mocks). Every mock draft
MUST append here and to `memory/mocks/` before the session ends. Read this
file FIRST at the start of every draft session.

## Automation

- 2026-07-05: Environment network policy blocks `*.nfl.com` (CONNECT 403).
  User must allow it in environment settings before anything works.
- 2026-07-05: All selectors in `src/selectors.js` are UNVERIFIED guesses.
  First mock is a calibration run: expect to babysit recon.js output and fix
  selectors live. Do not promise reliable picks until one full mock passes.
- Rule: keep the NFL queue loaded with the next ~5 intended picks at all
  times, so a browser crash degrades to queue-autodraft, not default-rank
  autodraft.

## Strategy

- 2026-07-05: Initial research done → see `strategy-2026.md`. Board in
  `data/rankings.csv` is a PRELIMINARY 52-row target/fade sheet, not a full
  draft-order board. Rows marked "verify" need confirmation (WebFetch was
  blocked; some team assignments come from search summaries of variable
  quality). Build the full 200-row board from the NFL draft room's own
  player list + ADP during the first mock — that's ground truth.

## Open questions for the user

- League settings: teams, scoring, roster slots, draft slot, draft date.
- Whether NFL login triggers 2FA/email code for this account.
