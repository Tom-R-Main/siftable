import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { allowed, operations } from '../packages/contracts/dist/index.js';

const basePrincipal = {
  id: randomUUID(),
  ownerId: randomUUID(),
  scopeId: null,
};

test('work.accept contract supports optional override flag defaulting to false', () => {
  const workId = randomUUID();
  const parsedDefault = operations['work.accept'].input.parse({
    id: workId,
    summary: 'Accepted after verification',
  });
  assert.deepEqual(parsedDefault, {
    id: workId,
    summary: 'Accepted after verification',
    override: false,
  });

  const parsedOverride = operations['work.accept'].input.parse({
    id: workId,
    summary: 'Approved human decision gate',
    override: true,
  });
  assert.deepEqual(parsedOverride, {
    id: workId,
    summary: 'Approved human decision gate',
    override: true,
  });

  assert.throws(() =>
    operations['work.accept'].input.parse({
      id: workId,
      summary: 'Bad extra field',
      extra: true,
    }),
  );
});

test('allowed() enforces granular work:accept permission without leaking other operator ops', () => {
  const owner = { ...basePrincipal, role: 'owner', permissions: [] };
  const standardWorker = {
    ...basePrincipal,
    role: 'agent',
    permissions: ['foundation:read', 'projects:read', 'context:read', 'work:read', 'work:write'],
  };
  const delegatedOrchestrator = {
    ...basePrincipal,
    role: 'agent',
    permissions: [
      'foundation:read',
      'projects:read',
      'context:read',
      'work:read',
      'work:write',
      'work:accept',
    ],
  };

  assert.equal(allowed(owner, 'work.accept'), true);
  assert.equal(allowed(standardWorker, 'work.accept'), false);
  assert.equal(allowed(standardWorker, 'work.claim'), true);
  assert.equal(allowed(standardWorker, 'work.review'), true);

  assert.equal(allowed(delegatedOrchestrator, 'work.accept'), true);
  assert.equal(allowed(delegatedOrchestrator, 'work.requeue'), false);
  assert.equal(allowed(delegatedOrchestrator, 'work.delete'), false);
  assert.equal(allowed(delegatedOrchestrator, 'work.cancel'), false);
  assert.equal(allowed(delegatedOrchestrator, 'modules.set'), false);
  assert.equal(allowed(delegatedOrchestrator, 'extensions.define'), false);
});
