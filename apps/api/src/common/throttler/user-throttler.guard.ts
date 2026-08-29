import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * Rate limits per authenticated user (spec §4 / §7: 100 requests per minute per user),
 * falling back to the client IP for unauthenticated requests.
 *
 * The user id is taken from the JWT `sub` claim in the Authorization header. The token is
 * decoded (not verified) solely to bucket requests — real authentication is still enforced
 * by JwtAuthGuard on protected routes, so an forged token only shares a throttling bucket.
 */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const request = req as unknown as Request;
    const subject = subjectFromBearer(request.headers?.authorization);
    return Promise.resolve(subject ?? request.ip ?? 'unknown');
  }
}

/** Extracts `user:<sub>` from a Bearer token's payload, or null when absent/malformed. */
function subjectFromBearer(header?: string): string | null {
  if (!header?.startsWith('Bearer ')) return null;
  const payload = header.slice(7).split('.')[1];
  if (!payload) return null;
  try {
    const json = Buffer.from(payload, 'base64url').toString('utf8');
    const { sub } = JSON.parse(json) as { sub?: unknown };
    return typeof sub === 'string' ? `user:${sub}` : null;
  } catch {
    return null;
  }
}
