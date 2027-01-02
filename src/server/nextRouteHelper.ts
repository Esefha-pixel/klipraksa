import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { AiProviderConfig, HandlerResult } from './handlers';

const MAX_BODY_BYTES = 256 * 1024;
const textEncoder = new TextEncoder();

function cleanValue(value: unknown, placeholders: string[] = []): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (placeholders.includes(trimmed)) return undefined;
  return trimmed;
}

async function resolveAiProviderConfig(): Promise<AiProviderConfig> {
  let cfEnv: Record<string, unknown> | undefined;
  let hasCfContext = false;

  try {
    const ctx = await getCloudflareContext({ async: true });
    hasCfContext = Boolean(ctx);
    cfEnv = ctx?.env as Record<string, unknown> | undefined;
  } catch {
    // Running outside Cloudflare Workers context (standard Node.js / dev server)
  }

  const pick = (name: string, placeholders: string[] = []) =>
    cleanValue(cfEnv?.[name], placeholders) ?? cleanValue(process.env[name], placeholders);

  const geminiApiKey =
    pick('GEMINI_API_KEY', ['MY_GEMINI_API_KEY']) ??
    pick('GOOGLE_API_KEY', ['MY_GEMINI_API_KEY']);

  const freeLlmBaseUrl = pick('FREELLMAPI_BASE_URL', [
    'https://freellmapi.example.com',
    'YOUR_FREELLMAPI_URL',
  ]);
  const freeLlmApiKey = pick('FREELLMAPI_API_KEY', [
    'freellmapi-your-unified-key',
    'MY_FREELLMAPI_KEY',
  ]);
  const freeLlmModel = pick('FREELLMAPI_MODEL');

  if (!geminiApiKey && !freeLlmBaseUrl) {
    console.warn(
      `[Klipraksa API] Belum ada provider AI aktif (cloudflareContext=${hasCfContext}, hasFreeLlm=${Boolean(freeLlmBaseUrl)}, hasGemini=${Boolean(geminiApiKey)})`
    );
  }

  return {
    geminiApiKey,
    freeLlmBaseUrl,
    freeLlmApiKey,
    freeLlmModel,
  };
}

export async function runJsonApiHandler(
  req: NextRequest,
  handler: (payload: unknown, aiConfig?: AiProviderConfig) => Promise<HandlerResult>
): Promise<NextResponse> {
  try {
    const raw = await req.text();
    if (textEncoder.encode(raw).byteLength > MAX_BODY_BYTES) {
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

    const aiConfig = await resolveAiProviderConfig();
    const result = await handler(payload, aiConfig);
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    console.error('Unhandled Next.js API route error:', err);
    return NextResponse.json(
      { error: 'Terjadi kesalahan internal pada server.' },
      { status: 500 }
    );
  }
}
