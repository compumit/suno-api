import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function listRouteFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listRouteFiles(full));
    else if (entry.name === 'route.ts') out.push(full);
  }
  return out;
}

test('all 12 API routes enforce requireApiAuth directly and avoid wildcard CORS', () => {
  const routes = listRouteFiles(path.join(root, 'src', 'app'));
  assert.equal(routes.length, 12, `expected 12 route handlers, found ${routes.length}`);
  for (const route of routes) {
    const src = fs.readFileSync(route, 'utf8');
    assert.ok(src.includes('requireApiAuth(req)'), `${route} must call requireApiAuth(req)`);
    assert.equal(src.includes("'Access-Control-Allow-Origin': '*'"), false, `${route} must not emit wildcard CORS`);
  }
});

test('auth guard fails closed with 503/401 and constant-time comparison', () => {
  const src = fs.readFileSync(path.join(root, 'src', 'lib', 'auth.ts'), 'utf8');
  assert.ok(src.includes('timingSafeEqual'), 'must use timingSafeEqual');
  assert.ok(src.includes('status: 503'), 'must fail closed with 503 when SUNO_API_SECRET is unset');
  assert.ok(src.includes('status: 401'), 'must reject invalid credentials with 401');

  const safePattern = /^[A-Za-z0-9_-]{1,128}$/;
  assert.equal(safePattern.test('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(safePattern.test('../billing/info'), false);
  assert.equal(safePattern.test('abc/def'), false);
  assert.equal(safePattern.test('abc?foo=bar'), false);
  assert.equal(safePattern.test(''), false);
});

test('Dockerfile does not bake SUNO_COOKIE into build ARG or ENV', () => {
  const df = fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8');
  assert.equal(/^\s*ARG\s+SUNO_COOKIE/m.test(df), false);
  assert.equal(/^\s*ENV\s+SUNO_COOKIE/m.test(df), false);
});
