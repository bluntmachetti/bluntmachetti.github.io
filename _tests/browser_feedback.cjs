/* Optional local browser test. No service credentials or external feedback. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');

const site = path.resolve(process.argv[2] || '_site');
const enabled = process.argv.includes('--enabled');
const scriptFixture = `
  window.feedbackFixture = {...document.currentScript.dataset};
  const frame = document.createElement('iframe');
  frame.title = 'Local discussion fixture';
  frame.className = 'giscus-frame';
  frame.srcdoc = '<p>Local fixture only</p>';
  document.currentScript.closest('.giscus').appendChild(frame);
`;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let file = path.resolve(site, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(site + path.sep) && file !== site) throw new Error('Outside site');
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  } catch (_) {
    res.statusCode = 404;
    res.end('Not found');
  }
});

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: true
  });
  try {
    for (const [slug, term] of [
      ['i-learn-by-building', 'essay:i-learn-by-building'],
      ['agentic-organisations', 'essay:agentic-organisations']
    ]) {
      for (const width of [1440, 390, 320]) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
        let requests = 0;
        const page = await context.newPage();
        await page.route('**/*', async route => {
          const url = route.request().url();
          if (url === 'https://giscus.app/client.js') {
            requests++;
            if (requests === 1) return route.abort();
            return route.fulfill({ status: 200, contentType: 'text/javascript', body: scriptFixture });
          }
          if (url.startsWith(origin + '/')) return route.continue();
          return route.abort();
        });
        await page.goto(origin + '/writing/' + slug + '/');
        const section = page.locator('#feedback');
        const privatePanel = section.locator('.feedback-private');
        assert.equal(await section.count(), 1);
        assert.equal(requests, 0, 'No Giscus traffic on initial load');
        const privateSummary = privatePanel.locator('summary');
        await privateSummary.focus();
        await page.keyboard.press('Enter');
        assert.equal(await privatePanel.getAttribute('open'), '');
        const reference = privatePanel.locator('#feedback-reference');
        assert.equal(await reference.getAttribute('readonly'), '');
        assert.match(await reference.inputValue(), new RegExp('https://bluntmachetti.github.io/writing/' + slug + '/'));
        await privatePanel.locator('.feedback-copy').click();
        await privatePanel.getByRole('status').waitFor({ state: 'visible' });
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await reference.inputValue());
        const box = await section.boundingBox();
        assert.ok(box.x >= -1 && box.x + box.width <= width + 1, 'Panel fits viewport');
        const overflow = await section.evaluate(el => el.scrollWidth - el.clientWidth);
        assert.ok(overflow <= 1, 'Feedback contents fit panel');
        assert.equal(await privatePanel.getByText('Redoubt Labs contact form').getAttribute('href'), 'https://redoubtlabs.io/#collaborate');
        if (enabled) {
          const summary = section.locator('.feedback-discussion summary');
          await summary.focus();
          await page.keyboard.press('Enter');
          await section.locator('.feedback-retry').waitFor({ state: 'visible' });
          assert.equal(requests, 1);
          await section.locator('.feedback-retry').click();
          await section.locator('.giscus-frame').waitFor({ state: 'visible' });
          const cfg = await page.evaluate(() => window.feedbackFixture);
          assert.equal(cfg.term, term);
          assert.equal(cfg.mapping, 'specific');
          assert.equal(cfg.strict, '1');
          assert.equal(cfg.theme, 'dark_dimmed');
          assert.equal(cfg.loading, 'lazy');
          assert.equal(cfg.reactionsEnabled, '0');
          assert.equal(cfg.emitMetadata, '0');
          await summary.click();
          await summary.click();
          assert.equal(requests, 2, 'Reopen does not duplicate the embed');
        } else {
          assert.equal(await section.locator('.feedback-discussion').count(), 0);
          assert.equal(requests, 0);
        }
        if (process.env.FEEDBACK_SCREENSHOTS && width !== 320) {
          await section.screenshot({ path: path.join(process.env.FEEDBACK_SCREENSHOTS, slug + '-' + width + (enabled ? '-enabled' : '') + '.png') });
        }
        await page.emulateMedia({ media: 'print' });
        assert.equal(await section.isVisible(), false, 'Printed article excludes feedback UI');
        await context.close();
      }
      const noScript = await browser.newContext({ javaScriptEnabled: false });
      const page = await noScript.newPage();
      await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
      await page.goto(origin + '/writing/' + slug + '/');
      await page.locator('.feedback-private summary').click();
      assert.ok(await page.getByText('Redoubt Labs contact form').isVisible());
      assert.ok(await page.locator('#feedback-reference').isVisible());
      assert.equal(await page.locator('.feedback-copy').isVisible(), false);
      await noScript.close();
    }
    console.log('PASS: feedback on desktop, 390px and 320px; keyboard/copy, gated embed, retry, no-JS and print.');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch(error => { server.close(); console.error(error); process.exitCode = 1; });
