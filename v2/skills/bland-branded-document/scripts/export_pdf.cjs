#!/usr/bin/env node
// Render authored HTML as a PDF; interactive review uses the available browser tools.
const { mkdir, readFile } = require('node:fs/promises');
const { dirname, resolve } = require('node:path');

async function main() {
  const [htmlPath, output, ...options] = process.argv.slice(2);
  if (!htmlPath || !output || (options.length && (options.length !== 2 || options[0] !== '--browser-path'))) {
    throw new Error('Usage: export_pdf.cjs <workspace-html-file> <output.pdf> [--browser-path <chromium>]');
  }
  let playwright;
  try {
    playwright = require.resolve('playwright');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    throw new Error('Playwright is missing. Set NODE_PATH to the trusted renderer host’s node_modules directory and retry. See SKILL.md for setup.');
  }
  const { chromium } = require(playwright);
  const browser = await chromium.launch({ headless: true, ...(options[1] ? { executablePath: options[1] } : {}) });
  try {
    const page = await browser.newPage({ javaScriptEnabled: false, serviceWorkers: 'block', viewport: { width: 1100, height: 1200 } });
    await page.route('**/*', route => route.abort());
    await page.setContent(await readFile(htmlPath, 'utf8'), { waitUntil: 'load' });
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => Promise.all([document.fonts.load('15px Geist'), document.fonts.load('12px "Geist Mono"')]));
    await page.evaluate(() => document.fonts.ready);
    const fonts = await page.evaluate(() => {
      const faces = [...document.fonts];
      return ['Geist', 'Geist Mono'].every(name => faces.some(face => face.family.replaceAll('"', '').replaceAll("'", '') === name && face.status === 'loaded'));
    });
    if (!fonts) throw new Error('Geist fonts did not load. Resolve the font dependency before export.');
    const layout = await page.locator('.page').evaluateAll(pages => pages.map(page => {
      const rect = page.getBoundingClientRect();
      const content = page.querySelector('.page-content').getBoundingClientRect();
      const footer = page.querySelector('footer').getBoundingClientRect();
      return { width: page.clientWidth, height: page.clientHeight, scrollWidth: page.scrollWidth, scrollHeight: page.scrollHeight, contentBottom: content.bottom - rect.top, footerTop: footer.top - rect.top };
    }));
    if (!layout.length || layout.some(p => p.scrollWidth > p.width || p.scrollHeight > p.height || p.contentBottom > p.footerTop - 20)) {
      throw new Error('Page overflow or insufficient footer clearance: ' + JSON.stringify(layout));
    }
    const links = await page.locator('main a').evaluateAll(links => links.map(a => ({ text: a.textContent, url: a.href })));
    await mkdir(dirname(resolve(output)), { recursive: true });
    await page.pdf({ path: output, format: 'Letter', printBackground: true, preferCSSPageSize: true });
    console.log(JSON.stringify({ output, pages: layout.length, layout, links }, null, 2));
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
