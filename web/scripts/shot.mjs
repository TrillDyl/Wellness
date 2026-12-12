#!/usr/bin/env node
/**
 * Screenshots the app at iPhone size in headless Chrome, with a throwaway profile.
 *
 *   node scripts/shot.mjs --url "http://localhost:5181/?seed&tab=stats" --out /tmp/stats.png
 *   node scripts/shot.mjs --url ... --eval "document.querySelector('.foo').click()" --wait 800 --full
 *
 * --eval runs in the page after load (may be async, may be given several times, run in order,
 * with --wait ms after each). --full captures the whole scrolling page. --width/--height set the
 * viewport (default 390×844 at 2×). Prints console errors from the page.
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : fallback
}
const evals = args.flatMap((a, i) => (a === '--eval' ? [args[i + 1]] : []))
const url = opt('url')
const out = opt('out', 'shot.png')
const wait = Number(opt('wait', 600))
const width = Number(opt('width', 390))
const height = Number(opt('height', 844))
const full = args.includes('--full')
if (!url) {
  console.error('usage: shot.mjs --url URL [--out file.png] [--eval js]... [--wait ms] [--full]')
  process.exit(2)
}

const chromePath = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const profile = mkdtempSync(join(tmpdir(), 'shot-'))
const port = 9400 + Math.floor(Math.random() * 500)
const chrome = spawn(chromePath, [`--headless=new`, `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {}
    await sleep(100)
  }
  throw new Error('Chrome did not start')
}

try {
  const ws = new WebSocket(await connect())
  await new Promise((r) => (ws.onopen = r))
  let id = 0
  const pending = new Map()
  const errors = []
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data)
    if (d.id) {
      pending.get(d.id)?.(d)
      pending.delete(d.id)
    } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text)
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description).join(' '))
  }
  const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
  await send('Page.navigate', { url })
  // Wait for the app to render something.
  for (let i = 0; i < 100; i++) {
    const r = await send('Runtime.evaluate', { expression: "!!document.querySelector('#app > *')", returnByValue: true })
    if (r.result?.result?.value) break
    await sleep(100)
  }
  await sleep(wait)
  for (const expr of evals) {
    const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true })
    if (r.result?.exceptionDetails) errors.push('eval: ' + (r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails.text))
    await sleep(wait)
  }
  let clip
  if (full) {
    const m = await send('Page.getLayoutMetrics')
    const h = Math.ceil(m.result.cssContentSize.height)
    await send('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: 2, mobile: true })
    await sleep(300)
    clip = { x: 0, y: 0, width, height: h, scale: 1 }
  }
  const shot = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip, captureBeyondViewport: true } : {}) })
  writeFileSync(out, Buffer.from(shot.result.data, 'base64'))
  console.log(`saved ${out}`)
  if (errors.length) console.log('page errors:\n' + errors.join('\n'))
  ws.close()
} finally {
  chrome.kill()
  await sleep(200)
  rmSync(profile, { recursive: true, force: true })
}
