import { chromium } from 'playwright';
import fs from 'node:fs';
import { LOGIN } from './selectors.js';

const STATE_PATH = new URL('../.session/storage-state.json', import.meta.url).pathname;

// Credentials come from env vars set in the shell for the session — NEVER
// committed to the repo. export NFL_EMAIL=... NFL_PASSWORD=...
export function credentials() {
  const { NFL_EMAIL, NFL_PASSWORD } = process.env;
  if (!NFL_EMAIL || !NFL_PASSWORD) {
    throw new Error('Set NFL_EMAIL and NFL_PASSWORD env vars (do not commit them).');
  }
  return { email: NFL_EMAIL, password: NFL_PASSWORD };
}

export async function launch() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PW_CHROMIUM_PATH || undefined,
  });
  const context = await browser.newContext({
    storageState: fs.existsSync(STATE_PATH) ? STATE_PATH : undefined,
    viewport: { width: 1440, height: 900 },
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  });
  return { browser, context };
}

export async function saveSession(context) {
  fs.mkdirSync(new URL('../.session', import.meta.url).pathname, { recursive: true });
  await context.storageState({ path: STATE_PATH });
}

// Returns a logged-in page. Reuses saved cookies when possible so we only
// hit the login form (the riskiest step) once per container.
export async function loggedInPage(context) {
  const page = await context.newPage();
  await page.goto('https://fantasy.nfl.com/', { waitUntil: 'domcontentloaded' });

  if (await page.locator(LOGIN.loggedInMarker).first().isVisible().catch(() => false)) {
    return page; // cookie session still valid
  }

  const { email, password } = credentials();
  await page.goto(LOGIN.url, { waitUntil: 'domcontentloaded' });
  await page.locator(LOGIN.email).first().fill(email);
  await page.locator(LOGIN.password).first().fill(password);
  await page.locator(LOGIN.submit).first().click();
  await page.waitForLoadState('networkidle');
  await saveSession(context);
  return page;
}
