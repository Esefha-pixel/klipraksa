import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { HandlerResult } from './handlers';

const MAX_BODY_BYTES = 256 * 1024;

async function resolveGeminiApiKey(): Promise<string | undefined> {
  const fromProcess = process.env.GEMINI_API_KEY?.trim();
  if (fromProcess && fromProcess !== 'MY_GEMINI_API_KEY') {
    return fromProcess;
  }

  try {
    const ctx = await getCloudflareContext({ async: true });
    const envRecord = ctx?.env as Record<string, unknown> | undefined;
    const fromCloudflare =
      typeof envRecord?.GEMINI_API_KEY === 'string' ? envRecord.GEMINI_API_KEY.trim() : '';
    if (fromCloudflare && fromCloudflare !== 'MY_GEMINI_API_KEY') {
      return fromCloudflare;
    }
  } catch {
    // Running outside Cloudflare Workers context (e.g. standard Node.js / dev server)
  }

  return undefined;
}

export async function runJsonApiHandler(
  req: NextRequest,
  handler: (payload: unknown, apiKey?: string) => Promise<HandlerResult>
): Promise<NextResponse> {
  try {
    const raw = await req.text();
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran data permintaan terlalu besar.' },
        { status: 413 }
      );
    }

    let payload: unknown = {};
    if (raw.trim().length > 0) {
      try {
        payload = JSON.parse(raw);
      } catch {
        return NextResponse.json(
          { error: 'Format JSON tidak valid.' },
          { status: 400 }
        );
      }
    }

    const apiKey = await resolveGeminiApiKey();
    const result = await handler(payload, apiKey);
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    console.error('Unhandled Next.js API route error:', err);
    return NextResponse.json(
      { error: 'Terjadi kesalahan internal pada server.' },
      { status: 500 }
    );
  }
}
