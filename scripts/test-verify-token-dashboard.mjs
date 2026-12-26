import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertLoopbackUrl,
  assertSafeTempDir,
  assertValidJourney,
  buildFixtureRecords,
} from './verify-token-dashboard.mjs';

test('assertLoopbackUrl accepts loopback and rejects remote URLs', () => {
  assert.equal(assertLoopbackUrl('http://127.0.0.1:8183/'), 'http://127.0.0.1:8183');
  assert.throws(() => assertLoopbackUrl('https://example.com'), /non-loopback/);
});

test('assertSafeTempDir rejects home dir DB paths', () => {
  assert.throws(() => assertSafeTempDir('/Users/luis/.claude'), /outside temp/);
  assert.ok(assertSafeTempDir('/tmp/token-dash-verify-123').includes('token-dash-verify-123'));
});

test('buildFixtureRecords includes duplicate streaming snapshot for dedup check', () => {
  const recs = buildFixtureRecords();
  const assistant = recs.filter((r) => r.type === 'assistant');
  assert.equal(assistant.length, 3);
  assert.equal(assistant[0].message.id, assistant[1].message.id);
  assert.notEqual(assistant[1].message.id, assistant[2].message.id);
});

test('assertValidJourney validates steps cleanly', () => {
  assert.equal(assertValidJourney({ id: 'dash', steps: [{ action: 'goto', path: '/' }, { action: 'screenshot', name: '01' }] }), true);
  assert.throws(() => assertValidJourney({ id: 'bad', steps: [{ action: 'eval' }] }), /unsupported action/);
});
