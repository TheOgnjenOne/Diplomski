import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { VoiceTokenService } from './voice-token.service';

const KEY = 'server-key-for-test';

function setup(key: string | undefined, request: () => Promise<string | undefined>) {
  class TestService extends VoiceTokenService {
    protected override requestToken(): Promise<string | undefined> {
      return request();
    }
  }
  return new TestService({ get: () => key } as unknown as ConfigService);
}

describe('VoiceTokenService', () => {
  it('returns the temporary token and never the server key', async () => {
    const result = await setup(KEY, async () => 'auth_tokens/abc').create();
    assert.equal(result.token, 'auth_tokens/abc');
    assert.ok(new Date(result.expiresAt).getTime() > Date.now());
    assert.ok(!JSON.stringify(result).includes(KEY));
  });

  it('reports voice as unavailable when no key is configured', async () => {
    await assert.rejects(setup(undefined, async () => 'x').create(), ServiceUnavailableException);
  });

  it('keeps the key out of both the error and the log when Google fails', async (t) => {
    const log = t.mock.method(Logger.prototype, 'error', () => undefined);
    const service = setup(KEY, async () => {
      throw new Error(`bad key ${KEY}`);
    });
    await assert.rejects(service.create(), (error: Error) => {
      assert.ok(error instanceof ServiceUnavailableException);
      assert.ok(!error.message.includes(KEY));
      return true;
    });
    assert.equal(log.mock.callCount(), 1);
    assert.ok(!String(log.mock.calls[0].arguments[0]).includes(KEY));
  });

  it('fails when Google returns no token', async () => {
    await assert.rejects(setup(KEY, async () => undefined).create(), ServiceUnavailableException);
  });
});
