import { NextRequest, NextResponse } from 'next/server';
import type { HandlerResult } from './handlers';

const MAX_BODY_BYTES = 256 * 1024;

export async function runJsonApiHandler(
  req: NextRequest,
  handler: (payload: unknown) => Promise<HandlerResult>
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

    const result = await handler(payload);
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    console.error('Unhandled Next.js API route error:', err);
    return NextResponse.json(
      { error: 'Terjadi kesalahan internal pada server.' },
      { status: 500 }
    );
  }
}
