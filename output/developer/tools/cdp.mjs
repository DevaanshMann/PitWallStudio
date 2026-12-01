// Build verification tool (not part of the game). Minimal CDP driver: launches headless Chrome, opens pages, records console errors + network.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch(port) {
  // A browser left on this port (e.g. from an aborted run) would be reused with its old profile.
  try {
    await fetch(`http://127.0.0.1:${port}/json/version`);
    throw new Error(`port ${port} is already in use by another browser`);
  } catch (e) {
    if (e.message.includes('already in use')) throw e;
  }
  const dir = mkdtempSync(join(process.env.SCRATCH || tmpdir(), 'chrome-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`,
    '--no-first-run', '--no-default-browser-check', '--window-size=1500,1100', '--mute-audio', '--allow-file-access-from-files=false', 'about:blank'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) break; } catch {}
    await sleep(200);
  }
  // kill() ends the whole process group (browser, GPU and renderer helpers).
  const kill = () => { try { process.kill(-proc.pid, 'SIGKILL'); } catch (e) { /* already gone */ } };
  process.on('exit', kill);
  return { proc: { kill }, port };
}

// opts: { initScripts: [source], reducedMotion: bool }
export async function openPage(browser, url, opts = {}) {
  const r = await fetch(`http://127.0.0.1:${browser.port}/json/new?about:blank`, { method: 'PUT' });
  const target = await r.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res) => ws.addEventListener('open', res));
  let id = 0; const pending = new Map();
  const page = { errors: [], requests: [], ws };
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
    if (msg.method === 'Runtime.exceptionThrown') page.errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) page.errors.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (msg.method === 'Log.entryAdded' && ['error', 'warning'].includes(msg.params.entry.level)) page.errors.push(`log.${msg.params.entry.level}: ${msg.params.entry.text}`);
    if (msg.method === 'Network.requestWillBeSent') page.requests.push(msg.params.request.url);
    if (msg.method === 'Page.javascriptDialogOpening') page.send('Page.handleJavaScriptDialog', { accept: page.acceptDialog ?? true });
  });
  page.send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  page.eval = async (expr) => {
    const r = await page.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails));
    return r.result.result.value;
  };
  page.key = async (key) => {
    const code = key === ' ' ? 'Space' : /\d/.test(key) ? `Digit${key}` : `Key${key.toUpperCase()}`;
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: key });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
  };
  // Waits until the expression is truthy.
  page.waitFor = async (expr, timeoutMs = 300000, stepMs = 50) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) { const v = await page.eval(expr); if (v) return v; await sleep(stepMs); }
    throw new Error(`timeout waiting for ${expr}`);
  };
  // Trusted mouse click at the centre of the first element matching `selector`.
  page.clickEl = async (selector) => {
    const r = await page.eval(`(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
    await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r[0], y: r[1], button: 'left', clickCount: 1 });
    await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r[0], y: r[1], button: 'left', clickCount: 1 });
  };
  await page.send('Runtime.enable'); await page.send('Log.enable'); await page.send('Network.enable'); await page.send('Page.enable');
  for (const source of opts.initScripts || []) await page.send('Page.addScriptToEvaluateOnNewDocument', { source });
  if (opts.reducedMotion) await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await page.send('Page.navigate', { url });
  await sleep(800);
  return page;
}
