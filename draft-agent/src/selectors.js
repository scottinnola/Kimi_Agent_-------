// Single source of truth for every DOM selector we touch on fantasy.nfl.com.
// NONE of these are verified yet — they are best guesses to be calibrated
// against recon.js output during the first mock draft. When a selector breaks,
// fix it HERE and note it in memory/learnings.md.

export const LOGIN = {
  url: 'https://fantasy.nfl.com/account/sign-in',
  email: 'input[type="email"], input[name="email"], #email',
  password: 'input[type="password"], input[name="password"], #password',
  submit: 'button[type="submit"]',
  // Post-login sanity check: something that only exists when authenticated.
  loggedInMarker: '[class*="user"], [id*="user"], a[href*="logout"]',
};

export const LOBBY = {
  mockLobbyUrl: 'https://fantasy.nfl.com/draftcenter/mockdrafts',
  joinButton: 'a[href*="mock"], button:has-text("Join")',
};

export const DRAFT_ROOM = {
  // The on-the-clock indicator and timer.
  clock: '[class*="timer"], [class*="clock"], [id*="timer"]',
  onTheClockTeam: '[class*="onTheClock"], [class*="on-the-clock"]',
  myTurnMarker: '[class*="yourPick"], [class*="my-turn"], [class*="userPick"]',

  // Player list / search.
  playerSearch: 'input[type="search"], input[placeholder*="Search"], input[placeholder*="player"]',
  playerRows: '[class*="playerList"] tr, [class*="player-list"] li, table tbody tr',
  playerNameInRow: '[class*="playerName"], a[href*="playerId"], .name',

  // Actions.
  draftButton: 'button:has-text("Draft"), a:has-text("Draft"), [class*="draftButton"]',
  queueButton: 'button:has-text("Queue"), [class*="queue"] button, [class*="addToQueue"]',
  confirmButton: 'button:has-text("Confirm"), button:has-text("Yes")',

  // State readers.
  pickHistory: '[class*="draftResults"], [class*="pick-history"], [class*="results"]',
  myRoster: '[class*="myTeam"], [class*="roster"], [id*="roster"]',
};
