// First-contact calibration: log in, walk to the mock draft lobby, and dump
// screenshots + HTML so selectors.js can be corrected against reality.
import fs from 'node:fs';
import { launch, loggedInPage } from './browser.js';
import { LOBBY } from './selectors.js';

const OUT = new URL('../.recon', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

const { browser, context } = await launch();
try {
  const page = await loggedInPage(context);

  const dump = async (name) => {
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
    fs.writeFileSync(`${OUT}/${name}.html`, await page.content());
    console.log(`dumped ${name} — url: ${page.url()}`);
  };

  await dump('01-home');
  await page.goto(LOBBY.mockLobbyUrl, { waitUntil: 'domcontentloaded' }).catch((e) => console.log('lobby nav failed:', e.message));
  await dump('02-mock-lobby');
} finally {
  await browser.close();
}
