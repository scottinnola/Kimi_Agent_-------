# NFL Fantasy Draft Agent

Claude-driven live drafter for fantasy.nfl.com (web draft room). Built to be
trained in **mock drafts**, then run the **real draft** with everything learned.

## How it works

- Claude (in a Claude Code web session) drives a real Chromium browser via
  Playwright against the fantasy.nfl.com draft room.
- Every mock draft produces notes in `memory/` — committed to this branch.
  That's the persistent brain: sessions are ephemeral, the git branch is not.
- Before the real draft, Claude reads all of `memory/` and `data/rankings.csv`
  and applies the lessons.

## Prerequisites (user)

1. **Network access**: the Claude Code environment must allow `*.nfl.com`
   (environment settings → Network access). Currently the default policy
   blocks it — this is the #1 gate.
2. **Login**: NFL.com email + password, with no 2FA/email-code challenge.
3. For the real draft: league URL, draft date/time, draft slot, scoring type.

## Runbook

```bash
cd draft-agent
npm install            # playwright is used via preinstalled browsers
node src/recon.js      # STEP 1: log in, screenshot + dump DOM of lobby/draft room
                       # → used to calibrate selectors.js on first contact
node src/watch.js      # STEP 2: sit in a draft room, print state every few seconds
```

There is deliberately **no fully-autonomous pick loop script**. During a draft,
Claude itself is the loop: it calls the helpers in `src/draftRoom.js` from
short Node scripts each pick, reading the board, checking roster needs against
`src/strategy.js`, and clicking the pick. The scripts are the hands; Claude is
the brain. A 60-second clock is plenty.

## Layout

- `src/selectors.js` — every DOM selector in one place. **Expected to be wrong
  until first recon**; calibrate here, nowhere else.
- `src/browser.js` — launch/login/session persistence.
- `src/draftRoom.js` — read draft state, queue players, make a pick.
- `src/strategy.js` — value-based recommendation from rankings + roster state.
- `src/recon.js`, `src/watch.js` — calibration & monitoring entry points.
- `data/rankings.csv` — the board (rank, player, pos, team, tier, note).
- `memory/learnings.md` — cross-draft lessons (automation + strategy).
- `memory/mocks/` — one report per mock draft.

## Draft-day flow (real draft)

1. A scheduled trigger wakes the session ~20 min before draft time.
2. Claude reads `memory/`, logs in, joins the room, verifies selectors with a
   dry read, and posts a "ready" status.
3. Drafts live. Afterwards: writes a report, commits, pushes.
