import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'qa-evidence');
const PORT = 4175;
const URL = `http://127.0.0.1:${PORT}/`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
};

function startStaticServer() {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(distDir)) {
      reject(new Error(`Missing build directory: ${distDir}. Run vite build first.`));
      return;
    }
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const relPath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const fullPath = path.join(distDir, relPath);
      if (!fullPath.startsWith(distDir) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

async function launchBrowser() {
  const webglArgs = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
  ];

  const candidates = [
    { label: 'playwright-chromium', opts: { headless: true, args: webglArgs } },
    {
      label: 'system-chrome',
      opts: {
        headless: true,
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        args: webglArgs,
      },
    },
    {
      label: 'system-edge',
      opts: {
        headless: true,
        executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        args: webglArgs,
      },
    },
  ];

  let lastErr = null;
  for (const cand of candidates) {
    if (cand.opts.executablePath && !fs.existsSync(cand.opts.executablePath)) {
      continue;
    }
    try {
      const browser = await chromium.launch(cand.opts);
      return { browser, launcher: cand.label };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Unable to launch Chromium/Chrome/Edge');
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const server = await startStaticServer();
  const consoleErrors = [];
  const pageErrors = [];

  let browser;
  try {
    const launched = await launchBrowser();
    browser = launched.browser;

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });

    await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForFunction(() => Boolean(window.__MANFEN_DEBUG__), { timeout: 15000 });
    await page.waitForTimeout(500);

    const canvasInfo = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      if (!c) return { exists: false, width: 0, height: 0 };
      const r = c.getBoundingClientRect();
      return { exists: true, width: r.width, height: r.height };
    });

    const titleSnap = await page.evaluate(() => window.__MANFEN_DEBUG__.getSnapshot());
    await page.screenshot({ path: path.join(outDir, '01-title.png') });

    // Start game
    await page.click('#btn-start');
    await page.waitForTimeout(400);
    const playStartSnap = await page.evaluate(() => window.__MANFEN_DEBUG__.getSnapshot());
    await page.screenshot({ path: path.join(outDir, '02-playing.png') });

    // Simulate movement + jump + dash
    await page.keyboard.down('KeyW');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(380);
    await page.keyboard.press('Space');
    await page.waitForTimeout(160);
    await page.keyboard.press('ShiftLeft');
    await page.waitForTimeout(320);
    await page.keyboard.up('KeyW');
    await page.keyboard.up('KeyD');
    await page.waitForTimeout(180);

    const actionSnap = await page.evaluate(() => window.__MANFEN_DEBUG__.getSnapshot());
    await page.screenshot({ path: path.join(outDir, '03-action.png') });

    // Pause
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const pauseSnap = await page.evaluate(() => window.__MANFEN_DEBUG__.getSnapshot());
    await page.screenshot({ path: path.join(outDir, '04-pause.png') });

    // Resume
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const resumeSnap = await page.evaluate(() => window.__MANFEN_DEBUG__.getSnapshot());

    const dx = Number(actionSnap.custom.playerX) - Number(playStartSnap.custom.playerX);
    const dz = Number(actionSnap.custom.playerZ) - Number(playStartSnap.custom.playerZ);
    const movedDistance = Number(Math.hypot(dx, dz).toFixed(3));

    const assertions = {
      zeroConsoleErrors: consoleErrors.length === 0,
      zeroPageErrors: pageErrors.length === 0,
      canvasNonZero: canvasInfo.exists && canvasInfo.width > 0 && canvasInfo.height > 0,
      titlePhaseValid: titleSnap.phase === 'title',
      playingPhaseValid: playStartSnap.phase === 'playing',
      movedIn3D: movedDistance > 0.5,
      pausedPhaseValid: pauseSnap.phase === 'paused',
      resumedPhaseValid: resumeSnap.phase === 'playing',
    };

    const allPassed = Object.values(assertions).every(Boolean);
    const report = {
      brand: 'Manfen WebForge',
      url: URL,
      launcher: launched.launcher,
      passed: allPassed,
      assertions,
      metrics: {
        canvas: canvasInfo,
        movedDistance,
        titleFrame: titleSnap.frame,
        actionFrame: actionSnap.frame,
        fps: actionSnap.fps,
      },
      snapshots: {
        title: titleSnap,
        playing: playStartSnap,
        action: actionSnap,
        pause: pauseSnap,
        resume: resumeSnap,
      },
      screenshots: [
        'qa-evidence/01-title.png',
        'qa-evidence/02-playing.png',
        'qa-evidence/03-action.png',
        'qa-evidence/04-pause.png',
      ],
      consoleErrors,
      pageErrors,
      timestamp: new Date().toISOString(),
    };

    fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2), 'utf-8');
    console.log(JSON.stringify({ passed: allPassed, assertions, movedDistance, launcher: launched.launcher }, null, 2));

    if (!allPassed) {
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
