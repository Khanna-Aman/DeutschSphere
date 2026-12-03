// tests/hygiene.test.mjs: deterministic repository hygiene, security, and CI invariants.
// Runs on Node's built-in test runner with zero third-party dependencies.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function collectFiles(relDirs, exts) {
  const results = [];
  for (const rel of relDirs) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) continue;
    const stat = fs.statSync(abs);
    if (stat.isFile()) {
      results.push(rel);
      continue;
    }
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      const childRel = path.join(rel, entry.name);
      if (entry.isDirectory()) {
        results.push(...collectFiles([childRel], exts));
      } else if (exts.some((ext) => entry.name.endsWith(ext))) {
        results.push(childRel);
      }
    }
  }
  return results;
}

test('LICENSE uses canonical MIT header for GitHub SPDX detection', () => {
  const lic = readText('LICENSE');
  assert.ok(
    lic.startsWith('MIT License\n\nCopyright (c) '),
    'LICENSE must start with canonical "MIT License\\n\\nCopyright (c) " to avoid NOASSERTION'
  );
  assert.ok(!lic.includes('\u2014'), 'LICENSE must not contain em dashes');
});

test('index.html enforces strict self-hosted CSP with zero third-party connect-src', () => {
  const html = readText('index.html');
  const match = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/);
  assert.ok(match, 'CSP meta tag must exist in index.html');
  const csp = match[1];
  assert.ok(csp.includes("default-src 'self'"), 'CSP must set default-src self');
  assert.ok(csp.includes("script-src 'self'"), 'CSP must set script-src self');
  assert.ok(csp.includes("connect-src 'self';"), 'CSP connect-src must be strictly self');
  assert.ok(csp.includes("object-src 'none'"), 'CSP must set object-src none');
  assert.ok(!csp.includes('formsubmit.co'), 'CSP must not allow formsubmit.co');
});

test('repository source, scripts, workflows, and key docs contain zero PII, FormSubmit relays, or local paths', () => {
  const files = collectFiles(
    [
      'app.js',
      'sw.js',
      'index.html',
      'README.md',
      'PRIVACY.md',
      'SECURITY.md',
      'VISION.md',
      'LICENSE',
      'js',
      'scripts',
      'tests',
      'docs',
      '.github/workflows',
    ],
    ['.js', '.mjs', '.py', '.html', '.md', '.yml', '.yaml']
  );

  const forbidden = [
    { name: 'raw personal email', re: /[a-z0-9._%+-]+@(gmail|yahoo|outlook|hotmail)\.[a-z]{2,}/i },
    { name: 'FormSubmit relay URL', re: /formsubmit\.co/i },
    { name: 'Windows personal/local drive path', re: /[A-Z]:\\(?:Users|deutschsphere|Aman)/ },
    { name: 'macOS personal home path', re: /\/Users\/aman\b/i },
  ];

  const violations = [];
  for (const rel of files) {
    if (rel === 'tests/hygiene.test.mjs') continue;
    const text = readText(rel);
    for (const rule of forbidden) {
      if (rule.re.test(text)) {
        violations.push(`${rel}: matched ${rule.name}`);
      }
    }
  }
  assert.deepEqual(violations, [], `Found hygiene violations:\n${violations.join('\n')}`);
});

test('new and overhauled docs, workflows, and hygiene tests contain zero em dashes (U+2014)', () => {
  const checked = [
    'README.md',
    'docs/architecture.md',
    'LICENSE',
    'tests/hygiene.test.mjs',
    ...collectFiles(['.github/workflows'], ['.yml', '.yaml']),
  ];
  const hits = [];
  for (const rel of checked) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Expected file to exist: ${rel}`);
    const text = fs.readFileSync(abs, 'utf8');
    if (text.includes('\u2014')) {
      hits.push(rel);
    }
  }
  assert.deepEqual(hits, [], `Found em dashes (U+2014) in: ${hits.join(', ')}`);
});

test('all GitHub Actions workflows pin actions to 40-hex commit SHAs with hardened permissions', () => {
  const workflows = collectFiles(['.github/workflows'], ['.yml', '.yaml']);
  assert.ok(workflows.length >= 4, 'Expected at least 4 GitHub Actions workflows');

  const shaUseRe = /^\s*-?\s*uses:\s*([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)@([0-9a-f]{40})\b/;
  const anyUseRe = /^\s*-?\s*uses:\s*(\S+)/;

  for (const rel of workflows) {
    const text = readText(rel);
    assert.ok(/^permissions:\s*\n\s+contents:\s*read/m.test(text), `${rel}: missing top-level permissions: contents: read`);
    assert.ok(/^concurrency:/m.test(text), `${rel}: missing concurrency group`);
    assert.ok(/timeout-minutes:\s*\d+/m.test(text), `${rel}: missing timeout-minutes`);
    assert.ok(/persist-credentials:\s*false/m.test(text), `${rel}: missing persist-credentials: false`);

    for (const line of text.split('\n')) {
      const m = line.match(anyUseRe);
      if (m) {
        assert.ok(shaUseRe.test(line), `${rel}: unpinned action reference: ${line.trim()}`);
      }
    }
  }
});
