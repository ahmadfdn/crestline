import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const gameRoot = join(root, 'game');
const shotsDir = join(root, 'screenshots');
const tmpDir = join(root, '.tmp');
const shotsConfig = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function findBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  throw new Error('No Chrome/Edge executable found for headless capture');
}

function startStaticServer() {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const target = resolve(join(gameRoot, normalize(pathname)));
      if (target !== gameRoot && !target.startsWith(gameRoot + sep)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      try {
        const st = statSync(target);
        if (!st.isFile()) { res.writeHead(404).end('Not Found'); return; }
        res.writeHead(200, {
          'content-type': MIME[extname(target).toLowerCase()] ?? 'application/octet-stream',
          'content-length': st.size,
          'cache-control': 'no-store',
        });
        createReadStream(target).pipe(res);
      } catch {
        res.writeHead(404).end('Not Found');
      }
    });
    server.listen(0, '127.0.0.1', () => resolveServer({ server, port: server.address().port }));
  });
}

async function waitForDevTools(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for Chrome DevTools endpoint');
}

function connectCdp(wsUrl) {
  return new Promise((resolveCdp, rejectCdp) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener('open', () => {
      resolveCdp({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const id = ++seq;
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        on(method, fn) {
          if (!listeners.has(method)) listeners.set(method, []);
          listeners.get(method).push(fn);
        },
        close() { ws.close(); },
      });
    });

    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) fn(msg.params);
      }
    });
    ws.addEventListener('error', rejectCdp);
  });
}

async function openAndWaitReady(cdp, url) {
  await cdp.send('Page.navigate', { url });
  let ready = false;
  for (let i = 0; i < 120; i++) {
    const res = await cdp.send('Runtime.evaluate', {
      expression: 'Boolean(window.__crestlineReady)',
      returnByValue: true,
    });
    if (res.result?.value === true) { ready = true; break; }
    await new Promise((r) => setTimeout(r, 120));
  }
  if (!ready) throw new Error(`Timed out waiting for __crestlineReady on ${url}`);
  await new Promise((r) => setTimeout(r, 450));
}

async function captureUnder256KiB(cdp, outPath) {
  for (const quality of [90, 86, 82, 76, 70]) {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality });
    const buf = Buffer.from(data, 'base64');
    if (buf.length <= 248 * 1024 || quality === 70) {
      writeFileSync(outPath, buf);
      return { bytes: buf.length, quality };
    }
  }
}

async function auditLayoutAndMath(cdp, label) {
  const res = await cdp.send('Runtime.evaluate', {
    expression: `(() => {
      const issues = [];
      const dbg = window.__crestlineDebug?.getState();
      if (!dbg) return { issues: ['Missing __crestlineDebug'], mathOk: false };
      const mathOk = dbg.totalScore === dbg.sortieSum && dbg.activeSortieScore === dbg.activeSortieSum;
      if (!mathOk) issues.push('Math mismatch: ' + JSON.stringify(dbg));

      // Check zero raw OS emojis in visible DOM
      const emojiRe = /[\\u{1F300}-\\u{1FAFF}]/u;
      if (emojiRe.test(document.body.innerText)) issues.push('Raw OS emoji detected in DOM');

      // Check horizontal/vertical clipping on cards
      const cards = document.querySelectorAll('.card-cream, .card-dark, .top-bar, .bottom-console, .cockpit-panel, .debrief-screen');
      for (const el of cards) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > window.innerWidth + 2 || r.left < -2) issues.push('Horiz viewport clip: ' + el.className);
        if (r.bottom > window.innerHeight + 2 || r.top < -2) issues.push('Vert viewport clip: ' + el.className);
      }

      // Check bleed-through on ramp & debrief
      if (dbg.screenMode === 'ramp' && document.querySelector('.top-bar')) issues.push('Flight top-bar leaked into ramp');
      if (dbg.screenMode === 'debrief' && document.querySelector('.top-bar')) issues.push('Flight top-bar leaked into debrief');

      return { issues, mathOk, screenMode: dbg.screenMode, totalScore: dbg.totalScore };
    })()`,
    returnByValue: true,
  });
  const out = res.result.value;
  if (!out.mathOk || out.issues.length > 0) {
    throw new Error(`Audit [${label}] failed: ${JSON.stringify(out)}`);
  }
  console.log(`Audit [${label}] PASS | mode=${out.screenMode} | score=${out.totalScore} | issues=0`);
}

async function main() {
  mkdirSync(shotsDir, { recursive: true });
  mkdirSync(tmpDir, { recursive: true });
  const browserPath = findBrowser();
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}/`;
  const cdpPort = 9322 + Math.floor(Math.random() * 400);
  const profileDir = join(tmpDir, `chrome-${Date.now()}`);
  mkdirSync(profileDir, { recursive: true });

  const chrome = spawn(browserPath, [
    '--headless=new',
    '--no-sandbox',
    '--hide-scrollbars',
    '--window-size=1280,720',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-unsafe-swiftshader',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${profileDir}`,
    'about:blank',
  ], { stdio: 'ignore' });

  const externalRequests = [];
  const runtimeErrors = [];

  try {
    const wsUrl = await waitForDevTools(cdpPort);
    const cdp = await connectCdp(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });

    cdp.on('Network.requestWillBeSent', (p) => {
      const u = p.request?.url || '';
      if (!u.startsWith(baseUrl) && !u.startsWith('data:') && u !== 'about:blank') {
        externalRequests.push(u);
      }
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      const msg = p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception';
      runtimeErrors.push(msg);
      console.error('PAGE EXCEPTION:', msg);
    });
    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error' || p.type === 'warning') {
        const msg = p.args?.map((a) => a.value ?? a.description).join(' ') || p.type;
        if (p.type === 'error') runtimeErrors.push(msg);
        console.error(`CONSOLE ${p.type.toUpperCase()}:`, msg);
      }
    });

    for (const s of shotsConfig.shots) {
      const url = `${baseUrl}${s.query}`;
      await openAndWaitReady(cdp, url);
      await auditLayoutAndMath(cdp, s.name);
      const outPath = join(shotsDir, s.name);
      const info = await captureUnder256KiB(cdp, outPath);
      console.log(`Captured ${s.name}: ${(info.bytes / 1024).toFixed(1)} KiB (q=${info.quality})`);
    }

    // break-ui stress checks
    for (const stress of ['extreme', 'zero']) {
      await openAndWaitReady(cdp, `${baseUrl}?shot=debrief&stress=${stress}`);
      await auditLayoutAndMath(cdp, `stress-${stress}`);
    }
    await openAndWaitReady(cdp, `${baseUrl}?shot=cover&stress=extreme`);
    await auditLayoutAndMath(cdp, 'cover-stress-extreme');

    if (externalRequests.length > 0) throw new Error(`External requests detected: ${externalRequests.join(', ')}`);
    if (runtimeErrors.length > 0) throw new Error(`Runtime errors detected: ${runtimeErrors.join(' | ')}`);
    console.log('ALL CAPTURES & CHECKS PASSED (0 external requests, 0 runtime errors)');
    cdp.close();
  } finally {
    chrome.kill('SIGTERM');
    server.close();
    try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
