import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getCorsHeaders } from '@/lib/utils';

const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export function assertSafeId(value: unknown, label = 'id'): string {
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${label}`);
  }
  const trimmed = value.trim();
  if (!SAFE_ID_PATTERN.test(trimmed)) {
    throw new Error(`Invalid ${label}`);
  }
  return trimmed;
}

export function constantTimeTokenMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function extractCallerToken(req: NextRequest): string {
  const auth = req.headers.get('authorization');
  if (auth) {
    const match = auth.match(/^Bearer\s+(.+)$/i);
    if (match && match[1]) return match[1].trim();
  }
  const apiKey = req.headers.get('x-api-key');
  if (apiKey) return apiKey.trim();
  return '';
}

/**
 * Fail-closed API authentication guard enforced directly inside every route handler.
 * Requires SUNO_API_SECRET to be set in the server environment.
 */
export function requireApiAuth(req: NextRequest): NextResponse | null {
  const cors = getCorsHeaders(req);
  const expected = (process.env.SUNO_API_SECRET || '').trim();
  if (!expected) {
    return new NextResponse(
      JSON.stringify({ error: 'API authentication is not configured' }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          ...cors,
        },
      }
    );
  }

  const provided = extractCallerToken(req);
  if (!constantTimeTokenMatch(provided, expected)) {
    return new NextResponse(
      JSON.stringify({ error: 'Unauthorized' }),
      {
        status: 401,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          ...cors,
        },
      }
    );
  }

  return null;
}
