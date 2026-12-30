// Makes each game's iPhone Home Screen icon (apple-touch-icon.png, 180x180) from its icon.svg,
// and the landing page's own from the icon.svg at the top of the repo (named "." here).
// Needs Playwright. Run after changing an icon.svg:  node tools/icons.cjs [game ...]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
(async () => {
  const games = process.argv.slice(2).length ? process.argv.slice(2) : ['.', ...fs.readdirSync(root)].filter((d) => fs.existsSync(path.join(root, d, 'icon.svg')));
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 180, height: 180 } });
  for (const g of games) {
    // The iPhone rounds the corners itself, so the background square loses its own.
    const svg = fs.readFileSync(path.join(root, g, 'icon.svg'), 'utf8').replace(/(<rect width="64" height="64") rx="\d+"/, '$1');
    await page.setContent(`<style>body{margin:0}svg{display:block;width:180px;height:180px}</style>${svg}`);
    await page.screenshot({ path: path.join(root, g, 'apple-touch-icon.png') });
    console.log('Made', g);
  }
  await browser.close();
})();
