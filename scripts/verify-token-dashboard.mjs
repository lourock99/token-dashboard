#!/usr/bin/env node
// Executable verification driver for Token Dashboard (offline CLI + HTTP/SSE dashboard).
// Subcommands:
//   seed-fixture <tmp-dir>
//   verify-cli <tmp-dir> [--out <file.json>]
//   doctor [--url http://127.0.0.1:8183]
//   run <journey.json> [--url http://127.0.0.1:8183] [--evidence-dir /tmp/verify-evidence/token-dashboard]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_URL = 'http://127.0.0.1:8183';
const DEFAULT_EVIDENCE_DIR = '/tmp/verify-evidence/token-dashboard';
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);
const CHROMIUM_RELATIVE_PATHS = [
  path.join('chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
  path.join('chrome-mac', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
  path.join('chrome-linux', 'chrome'),
];

const SUPPORTED_STEPS = new Set([
  'goto',
  'clickRole',
  'clickText',
  'clickSelector',
  'expectText',
  'reload',
  'waitMs',
  'snapshot',
  'screenshot',
]);

export function assertLoopbackUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid URL "${rawUrl}".`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || !LOOPBACK_HOSTS.has(parsed.hostname)) {
    throw new Error(`Refusing non-loopback URL "${rawUrl}". Token Dashboard is offline/local only.`);
  }
  return parsed.origin;
}

export function assertSafeTempDir(dirPath) {
  const resolved = path.resolve(dirPath).split(path.sep).join('/');
  const tmpRoots = ['/tmp/', '/private/tmp/', path.resolve(os.tmpdir()).split(path.sep).join('/') + '/'];
  if (!tmpRoots.some((prefix) => resolved.startsWith(prefix))) {
    throw new Error(`Refusing path outside temp directory: "${dirPath}". Never mutate ~/.claude/token-dashboard.db.`);
  }
  return path.resolve(dirPath);
}

export function assertValidJourney(journey) {
  if (!journey || typeof journey !== 'object') throw new Error('Journey must be a JSON object.');
  if (!journey.id || typeof journey.id !== 'string') throw new Error('Journey requires a non-empty string "id".');
  if (!Array.isArray(journey.steps) || journey.steps.length === 0) throw new Error('Journey requires a non-empty "steps" array.');
  for (const [i, step] of journey.steps.entries()) {
    if (!step || typeof step !== 'object' || !SUPPORTED_STEPS.has(step.action)) {
      throw new Error(`Step ${i} has unsupported action "${step?.action}".`);
    }
    if (step.action === 'goto' && typeof step.path !== 'string') {
      throw new Error(`Step ${i} (goto) requires string "path".`);
    }
    if ((step.action === 'snapshot' || step.action === 'screenshot') && typeof step.name !== 'string') {
      throw new Error(`Step ${i} (${step.action}) requires string "name".`);
    }
  }
  return true;
}

export function buildFixtureRecords() {
  const now = new Date().toISOString();
  return [
    {
      type: 'user',
      uuid: 'u-1',
      sessionId: 'sess-verify-1',
      timestamp: now,
      cwd: '/tmp/verify-demo',
      message: { role: 'user', content: 'Summarize verify fixtures' },
    },
    {
      type: 'assistant',
      uuid: 'a-1-snap1',
      sessionId: 'sess-verify-1',
      timestamp: now,
      cwd: '/tmp/verify-demo',
      message: {
        id: 'msg-verify-1',
        role: 'assistant',
        model: 'claude-sonnet-4-6',
        content: [{ type: 'text', text: 'Working...' }],
        usage: { input_tokens: 100, output_tokens: 10, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      },
    },
    {
      type: 'assistant',
      uuid: 'a-1-snap2',
      sessionId: 'sess-verify-1',
      timestamp: now,
      cwd: '/tmp/verify-demo',
      message: {
        id: 'msg-verify-1',
        role: 'assistant',
        model: 'claude-sonnet-4-6',
        content: [
          { type: 'text', text: 'Done reading.' },
          { type: 'tool_use', id: 'tool-1', name: 'Read', input: { file_path: '/tmp/verify-demo/README.md' } },
        ],
        usage: { input_tokens: 500, output_tokens: 120, cache_read_input_tokens: 200, cache_creation_input_tokens: 0 },
      },
    },
    {
      type: 'assistant',
      uuid: 'a-2',
      sessionId: 'sess-verify-1',
      timestamp: now,
      cwd: '/tmp/verify-demo',
      message: {
        id: 'msg-verify-2',
        role: 'assistant',
        model: 'claude-haiku-4-5',
        content: [{ type: 'text', text: 'Second turn complete.' }],
        usage: { input_tokens: 300, output_tokens: 80, cache_read_input_tokens: 100, cache_creation_input_tokens: 0 },
      },
    },
  ];
}

export function seedFixture(dirPath, repoRoot = process.cwd()) {
  const resolved = assertSafeTempDir(dirPath);
  const projectDir = path.join(resolved, 'projects', '-tmp-verify-demo');
  mkdirSync(projectDir, { recursive: true });
  const jsonlPath = path.join(projectDir, 'sess-verify-1.jsonl');
  const lines = buildFixtureRecords().map((r) => JSON.stringify(r)).join('\n') + '\n';
  writeFileSync(jsonlPath, lines, 'utf8');
  const dbPath = path.join(resolved, 'verify.db');
  const scanOut = execFileSync(
    'python3',
    [path.join(repoRoot, 'cli.py'), 'scan', '--db', dbPath, '--projects-dir', path.join(resolved, 'projects')],
    { encoding: 'utf8', cwd: repoRoot },
  ).trim();
  return { ok: true, dir: resolved, dbPath, jsonlPath, scanOut };
}

export function verifyCli(dirPath, outFile, repoRoot = process.cwd()) {
  const resolved = assertSafeTempDir(dirPath);
  const dbPath = path.join(resolved, 'verify.db');
  const projectsDir = path.join(resolved, 'projects');
  const runCmd = (sub) => execFileSync(
    'python3',
    [path.join(repoRoot, 'cli.py'), sub, '--db', dbPath, '--projects-dir', projectsDir],
    { encoding: 'utf8', cwd: repoRoot },
  ).trim();
  const today = runCmd('today');
  const stats = runCmd('stats');
  const tips = runCmd('tips');
  const turnsMatch = stats.match(/turns:\s*(\d+)/);
  const inputMatch = stats.match(/input:\s*([\d,]+)/);
  const outputMatch = stats.match(/output:\s*([\d,]+)/);
  const turns = turnsMatch ? Number(turnsMatch[1]) : -1;
  const inputTokens = inputMatch ? Number(inputMatch[1].replaceAll(',', '')) : -1;
  const outputTokens = outputMatch ? Number(outputMatch[1].replaceAll(',', '')) : -1;
  const dedupVerified = turns === 1 && inputTokens === 800 && outputTokens === 200;
  const summary = {
    ok: dedupVerified,
    expectedTurns: 1,
    actualTurns: turns,
    expectedInputTokens: 800,
    actualInputTokens: inputTokens,
    expectedOutputTokens: 200,
    actualOutputTokens: outputTokens,
    dedupVerified,
    today,
    stats,
    tips,
  };
  if (outFile) {
    mkdirSync(path.dirname(outFile), { recursive: true });
    writeFileSync(outFile, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  }
  return summary;
}

export function resolvePlaywrightCandidates({ homeDir = os.homedir(), env = process.env } = {}) {
  const candidates = [];
  if (env.PLAYWRIGHT_MODULE_PATH) candidates.push(env.PLAYWRIGHT_MODULE_PATH);
  candidates.push('playwright', 'playwright-core');
  const npxRoot = path.join(homeDir, '.npm', '_npx');
  if (existsSync(npxRoot)) {
    const discovered = [];
    for (const entry of readdirSync(npxRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      for (const [priority, pkg] of ['playwright', 'playwright-core'].entries()) {
        const pkgPath = path.join(npxRoot, entry.name, 'node_modules', pkg);
        if (!existsSync(pkgPath)) continue;
        let mtimeMs = 0;
        try {
          mtimeMs = statSync(pkgPath).mtimeMs;
        } catch {
          mtimeMs = 0;
        }
        discovered.push({ pkgPath, mtimeMs, priority });
      }
    }
    discovered.sort((a, b) => (b.mtimeMs - a.mtimeMs) || (a.priority - b.priority));
    for (const item of discovered) candidates.push(item.pkgPath);
  }
  return candidates;
}

export function findCachedChromium({ homeDir = os.homedir(), env = process.env } = {}) {
  if (env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH && existsSync(env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)) {
    return env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const cacheRoots = [
    path.join(homeDir, 'Library', 'Caches', 'ms-playwright'),
    path.join(homeDir, '.cache', 'ms-playwright'),
  ];
  for (const cacheRoot of cacheRoots) {
    if (!existsSync(cacheRoot)) continue;
    const dirs = readdirSync(cacheRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^chromium-\d+$/.test(entry.name))
      .map((entry) => ({ name: entry.name, revision: Number(entry.name.slice('chromium-'.length)) }))
      .sort((a, b) => b.revision - a.revision);
    for (const dir of dirs) {
      for (const rel of CHROMIUM_RELATIVE_PATHS) {
        const candidate = path.join(cacheRoot, dir.name, rel);
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  return null;
}

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  for (const candidate of resolvePlaywrightCandidates()) {
    try {
      const mod = require(candidate);
      if (mod && mod.chromium) return mod;
    } catch {
      // try next candidate
    }
  }
  throw new Error('Playwright not found. Install playwright or set PLAYWRIGHT_MODULE_PATH.');
}

function parseFlags(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

async function runDoctor(rawUrl) {
  const baseUrl = assertLoopbackUrl(rawUrl);
  const checks = [];
  const check = async (name, fn) => {
    try {
      const detail = await fn();
      checks.push({ name, ok: true, detail });
    } catch (err) {
      checks.push({ name, ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  };
  await check('home_200', async () => {
    const res = await fetch(`${baseUrl}/`);
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    return 'HTTP 200';
  });
  for (const ep of ['/api/overview', '/api/projects', '/api/sessions', '/api/tips', '/api/plan']) {
    await check(ep, async () => {
      const res = await fetch(`${baseUrl}${ep}`);
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
      await res.json();
      return 'JSON 200';
    });
  }
  const ok = checks.every((c) => c.ok);
  console.log(JSON.stringify({ ok, url: baseUrl, checks }, null, 2));
  process.exit(ok ? 0 : 1);
}

async function runJourney(journeyPath, rawUrl, evidenceDir) {
  const baseUrl = assertLoopbackUrl(rawUrl);
  const journey = JSON.parse(readFileSync(journeyPath, 'utf8'));
  assertValidJourney(journey);
  mkdirSync(evidenceDir, { recursive: true });

  const { chromium } = loadPlaywright();
  const launchOpts = { headless: true };
  const executablePath = findCachedChromium();
  if (executablePath) launchOpts.executablePath = executablePath;

  const browser = await chromium.launch(launchOpts);
  const pageErrors = [];
  const consoleErrors = [];
  const artifacts = [];
  const stepLog = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    for (const [index, step] of journey.steps.entries()) {
      const entry = { index, action: step.action, ok: false };
      try {
        switch (step.action) {
          case 'goto':
            await page.goto(new URL(step.path, baseUrl).toString(), { waitUntil: 'domcontentloaded' });
            entry.url = page.url();
            break;
          case 'clickRole':
            await page.getByRole(step.role, { name: step.name, exact: Boolean(step.exact) }).first().click();
            entry.name = step.name;
            break;
          case 'clickText':
            await page.getByText(step.text, { exact: Boolean(step.exact) }).first().click();
            entry.text = step.text;
            break;
          case 'clickSelector':
            await page.locator(step.selector).first().click();
            entry.selector = step.selector;
            break;
          case 'expectText':
            await page.getByText(step.text, { exact: Boolean(step.exact) }).first().waitFor({ state: 'visible', timeout: step.timeoutMs ?? 15000 });
            entry.text = step.text;
            break;
          case 'reload':
            await page.reload({ waitUntil: 'domcontentloaded' });
            entry.url = page.url();
            break;
          case 'waitMs':
            await page.waitForTimeout(step.ms ?? 250);
            break;
          case 'snapshot': {
            const text = await page.locator('body').ariaSnapshot();
            const out = path.join(evidenceDir, `${step.name}.aria.txt`);
            writeFileSync(out, text + '\n', 'utf8');
            artifacts.push(out);
            entry.artifact = out;
            break;
          }
          case 'screenshot': {
            const out = path.join(evidenceDir, `${step.name}.png`);
            await page.screenshot({ path: out, fullPage: Boolean(step.fullPage) });
            artifacts.push(out);
            entry.artifact = out;
            break;
          }
          default:
            throw new Error(`Unsupported step action "${step.action}".`);
        }
        entry.ok = true;
        stepLog.push(entry);
      } catch (err) {
        entry.error = err instanceof Error ? err.message : String(err);
        stepLog.push(entry);
        const transcript = { ok: false, id: journey.id, url: baseUrl, steps: stepLog, pageErrors, consoleErrors, artifacts };
        writeFileSync(path.join(evidenceDir, 'transcript.json'), JSON.stringify(transcript, null, 2) + '\n', 'utf8');
        console.error(JSON.stringify(transcript, null, 2));
        process.exit(1);
      }
    }

    const transcript = { ok: pageErrors.length === 0, id: journey.id, url: baseUrl, steps: stepLog, pageErrors, consoleErrors, artifacts };
    writeFileSync(path.join(evidenceDir, 'transcript.json'), JSON.stringify(transcript, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify({ ok: transcript.ok, id: journey.id, stepsPassed: stepLog.length, pageErrors: pageErrors.length, consoleErrors: consoleErrors.length, artifacts: artifacts.length }, null, 2));
    if (!transcript.ok) process.exit(1);
  } finally {
    await browser.close();
  }
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { positional, flags } = parseFlags(rest);
  switch (cmd) {
    case 'seed-fixture': {
      const res = seedFixture(positional[0], path.resolve(path.dirname(realpathSync(process.argv[1])), '..'));
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    case 'verify-cli': {
      const summary = verifyCli(
        positional[0],
        typeof flags.out === 'string' ? flags.out : null,
        path.resolve(path.dirname(realpathSync(process.argv[1])), '..'),
      );
      console.log(JSON.stringify(summary, null, 2));
      process.exit(summary.ok ? 0 : 1);
      return;
    }
    case 'doctor':
      await runDoctor(typeof flags.url === 'string' ? flags.url : DEFAULT_URL);
      return;
    case 'run': {
      const journeyPath = positional[0];
      if (!journeyPath) throw new Error('Usage: node scripts/verify-token-dashboard.mjs run <journey.json> [--url <url>] [--evidence-dir <dir>]');
      await runJourney(
        journeyPath,
        typeof flags.url === 'string' ? flags.url : DEFAULT_URL,
        typeof flags['evidence-dir'] === 'string' ? flags['evidence-dir'] : DEFAULT_EVIDENCE_DIR,
      );
      return;
    }
    default:
      throw new Error('Usage: node scripts/verify-token-dashboard.mjs <seed-fixture <dir> | verify-cli <dir> | doctor | run <journey.json>>');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
