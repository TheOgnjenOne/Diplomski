import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDateInput } from './tool-io';

describe('normalizeDateInput', () => {
  it('accepts ISO 8601 with a UTC offset', () => {
    assert.deepEqual(normalizeDateInput('2026-09-12T14:00:00+02:00'), {
      ok: true,
      iso: '2026-09-12T12:00:00.000Z',
    });
  });

  it('rejects a non-existent day even when an offset is given', () => {
    assert.equal(normalizeDateInput('2026-02-30T10:00:00+01:00').ok, false);
  });

  it('rejects a non-existent day without an offset', () => {
    assert.equal(normalizeDateInput('2026-02-30T10:00').ok, false);
    assert.equal(normalizeDateInput('2026-02-30').ok, false);
  });

  it('rejects a relative phrase', () => {
    assert.equal(normalizeDateInput('sutra u 10').ok, false);
  });
});
