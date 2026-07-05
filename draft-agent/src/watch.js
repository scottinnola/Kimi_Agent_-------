// Sit in a draft room (pass URL as argv[2]) and print state every 5s.
// Used to validate readState() against a live mock before trusting picks.
import { launch, loggedInPage } from './browser.js';
import { readState } from './draftRoom.js';

const roomUrl = process.argv[2];
if (!roomUrl) { console.error('usage: node src/watch.js <draft-room-url>'); process.exit(1); }

const { browser, context } = await launch();
const page = await loggedInPage(context);
await page.goto(roomUrl, { waitUntil: 'domcontentloaded' });

for (;;) {
  console.log(JSON.stringify(await readState(page), null, 2));
  await page.waitForTimeout(5000);
}
