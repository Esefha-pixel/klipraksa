import { GoogleGenAI } from '@google/genai';
import { fetchYouTubeContext } from './youtubeCaptionService';

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const ALLOWED_TONES = ['humoris', 'kontroversi', 'edukasi', 'motivasi'] as const;
const ALLOWED_PLATFORMS = ['tiktok', 'instagram', 'facebookReels', 'youtubeShorts', 'twitter'] as const;
const EMOJI_REGEX = /\p{Extended_Pictographic}/gu;

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

export interface AiProviderConfig {
  geminiApiKey?: string;
  freeLlmBaseUrl?: string;
  freeLlmApiKey?: string;
  freeLlmModel?: string;
}

const DEFAULT_FREELLM_MODEL = 'auto';
const FREELLM_TIMEOUT_MS = 45000;

function normalizeConfig(configOrKey?: string | AiProviderConfig): AiProviderConfig {
  if (typeof configOrKey === 'string') {
    return {
      geminiApiKey: configOrKey.trim() || undefined,
      freeLlmBaseUrl: process.env.FREELLMAPI_BASE_URL?.trim() || undefined,
      freeLlmApiKey: process.env.FREELLMAPI_API_KEY?.trim() || undefined,
      freeLlmModel: process.env.FREELLMAPI_MODEL?.trim() || undefined,
    };
  }
  return {
    geminiApiKey: (configOrKey?.geminiApiKey ?? process.env.GEMINI_API_KEY ?? '').trim() || undefined,
    freeLlmBaseUrl: (configOrKey?.freeLlmBaseUrl ?? process.env.FREELLMAPI_BASE_URL ?? '').trim() || undefined,
    freeLlmApiKey: (configOrKey?.freeLlmApiKey ?? process.env.FREELLMAPI_API_KEY ?? '').trim() || undefined,
    freeLlmModel: (configOrKey?.freeLlmModel ?? process.env.FREELLMAPI_MODEL ?? '').trim() || undefined,
  };
}

function getGeminiClient(apiKey?: string): GoogleGenAI | null {
  const normalizedKey = (apiKey ?? '').trim();
  if (!normalizedKey || normalizedKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: normalizedKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function normalizeFreeLlmEndpoint(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (cleanPath.endsWith('/v1/chat/completions')) {
      return `${parsed.origin}${cleanPath}`;
    }
    if (cleanPath.endsWith('/v1')) {
      return `${parsed.origin}${cleanPath}/chat/completions`;
    }
    return `${parsed.origin}${cleanPath}/v1/chat/completions`;
  } catch {
    return null;
  }
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  if (candidate.startsWith('{') && candidate.endsWith('}')) {
    return candidate;
  }
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

class FreeLlmError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function callFreeLlmJson(params: {
  baseUrl: string;
  apiKey?: string;
  model?: string;
  systemInstruction: string;
  userPrompt: string;
  schema: Record<string, unknown>;
}): Promise<string> {
  const endpoint = normalizeFreeLlmEndpoint(params.baseUrl);
  if (!endpoint) {
    throw new FreeLlmError(400, 'Format FREELLMAPI_BASE_URL tidak valid. Gunakan URL http:// atau https://.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.apiKey && params.apiKey !== 'MY_FREELLMAPI_KEY') {
    headers.Authorization = `Bearer ${params.apiKey}`;
  }

  const schemaInstruction = `${params.systemInstruction}\n\nWAJIB balas HANYA berupa satu objek JSON valid tanpa teks pembuka, penutup, atau markdown code fence, sesuai skema JSON berikut:\n${JSON.stringify(params.schema)}`;

  const sendRequest = async (includeResponseFormat: boolean) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FREELLM_TIMEOUT_MS);
    try {
      const body: Record<string, unknown> = {
        model: params.model || DEFAULT_FREELLM_MODEL,
        messages: [
          { role: 'system', content: schemaInstruction },
          { role: 'user', content: params.userPrompt },
        ],
        temperature: 0.7,
      };
      if (includeResponseFormat) {
        body.response_format = { type: 'json_object' };
      }

      return await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let res = await sendRequest(true);
  // Some free upstream providers reject response_format with HTTP 400; retry once without it
  if (res.status === 400) {
    res = await sendRequest(false);
  }

  if (!res.ok) {
    let detail = '';
    try {
      const errBody = await res.text();
      detail = errBody.slice(0, 200);
    } catch {
      // ignore read errors
    }
    throw new FreeLlmError(res.status, `FreeLLMAPI error HTTP ${res.status}${detail ? `: ${detail}` : ''}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: unknown } }>;
  };
  const content = data?.choices?.[0]?.message?.content;
  const rawText =
    typeof content === 'string'
      ? content
      : Array.isArray(content)
      ? content
          .map((part) => (typeof part === 'object' && part && 'text' in part ? String((part as { text: unknown }).text) : ''))
          .join('')
      : '';

  if (!rawText.trim()) {
    throw new FreeLlmError(502, 'FreeLLMAPI tidak mengembalikan teks respons.');
  }

  return extractJsonString(rawText);
}

function mapAiProviderError(err: unknown): HandlerResult {
  if (err instanceof FreeLlmError) {
    if (err.status === 401 || err.status === 403) {
      return {
        status: 403,
        body: { error: 'Autentikasi FreeLLMAPI ditolak. Periksa nilai FREELLMAPI_API_KEY di Variables and Secrets server.' },
      };
    }
    if (err.status === 429) {
      return {
        status: 429,
        body: { error: 'Kuota FreeLLMAPI sedang penuh. Coba beberapa saat lagi atau tambahkan provider lain di server FreeLLMAPI.' },
      };
    }
    if (err.status === 400) {
      return {
        status: 400,
        body: { error: err.message },
      };
    }
    return {
      status: 502,
      body: { error: 'Server FreeLLMAPI tidak dapat dijangkau atau mengalami gangguan. Periksa FREELLMAPI_BASE_URL dan status server Anda.' },
    };
  }
  return mapGeminiError(err);
}

function hasAnyAiProvider(config: AiProviderConfig): boolean {
  const hasFreeLlm = Boolean(config.freeLlmBaseUrl && normalizeFreeLlmEndpoint(config.freeLlmBaseUrl));
  const hasGemini = Boolean(config.geminiApiKey && config.geminiApiKey !== 'MY_GEMINI_API_KEY');
  return hasFreeLlm || hasGemini;
}

const NO_PROVIDER_ERROR: HandlerResult = {
  status: 503,
  body: {
    error:
      'Belum ada provider AI yang dikonfigurasi di server. Atur FREELLMAPI_BASE_URL (untuk FreeLLMAPI) atau GEMINI_API_KEY di Variables and Secrets server.',
  },
};

async function generateStructuredJson(params: {
  config: AiProviderConfig;
  systemInstruction: string;
  userPrompt: string;
  schema: Record<string, unknown>;
}): Promise<{ rawText: string; provider: 'freellmapi' | 'gemini' }> {
  const validFreeLlm = params.config.freeLlmBaseUrl
    ? normalizeFreeLlmEndpoint(params.config.freeLlmBaseUrl)
    : null;
  const geminiClient = getGeminiClient(params.config.geminiApiKey);

  if (validFreeLlm) {
    try {
      const rawText = await callFreeLlmJson({
        baseUrl: params.config.freeLlmBaseUrl!,
        apiKey: params.config.freeLlmApiKey,
        model: params.config.freeLlmModel,
        systemInstruction: params.systemInstruction,
        userPrompt: params.userPrompt,
        schema: params.schema,
      });
      return { rawText, provider: 'freellmapi' };
    } catch (freeErr) {
      console.warn('FreeLLMAPI request failed:', freeErr);
      if (!geminiClient) {
        throw freeErr;
      }
      // Fall back transparently to Gemini when configured
    }
  }

  if (!geminiClient) {
    throw new FreeLlmError(503, 'Tidak ada provider AI yang tersedia.');
  }

  const interaction = await createInteractionWithRetry(() =>
    geminiClient.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: params.systemInstruction,
      input: params.userPrompt,
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: params.schema,
      },
      store: false,
    })
  );

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('AI tidak mengembalikan hasil teks.');
  }
  return { rawText: extractJsonString(rawText), provider: 'gemini' };
}

function stripEmojis(text: string): string {
  return text
    .replace(EMOJI_REGEX, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function sanitizeDeep<T>(value: T): T {
  if (typeof value === 'string') {
    return stripEmojis(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = sanitizeDeep(v);
    }
    return out as T;
  }
  return value;
}

export function extractYouTubeId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Accept direct 11-character video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live' || p === 'v');
      if (markerIdx !== -1 && parts[markerIdx + 1]) {
        const candidate = parts[markerIdx + 1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

function mapGeminiError(err: unknown): HandlerResult {
  const maybeErr = err as { status?: number; code?: number; message?: string };
  const status = typeof maybeErr?.status === 'number' ? maybeErr.status : 0;
  const msg = typeof maybeErr?.message === 'string' ? maybeErr.message : '';

  if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      body: {
        error: 'Kunci API Gemini tidak valid atau akses ditolak. Silakan periksa nilai GEMINI_API_KEY di Variables and Secrets server.',
      },
    };
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      body: {
        error: 'Kuota API Gemini sedang penuh. Coba beberapa saat lagi atau periksa kuota billing API key Anda.',
      },
    };
  }
  if (status === 404 || msg.includes('NOT_FOUND')) {
    return {
      status: 502,
      body: {
        error: 'Model AI yang dikonfigurasi tidak tersedia saat ini. Silakan coba lagi nanti.',
      },
    };
  }
  return {
    status: 502,
    body: {
      error: 'Layanan AI sedang mengalami gangguan. Silakan coba kembali dalam beberapa saat.',
    },
  };
}

async function createInteractionWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 500 || status === 503 || status === 504;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

const CLIPS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    videoCoreMessage: { type: 'string' },
    clips: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          viralScore: { type: 'number' },
          startTime: { type: 'number' },
          endTime: { type: 'number' },
          duration: { type: 'number' },
          reasonViral: { type: 'string' },
          hookSubtitle: { type: 'string' },
          category: { type: 'string' },
          suggestedAspectRatio: { type: 'string' },
          visualHookTitles: {
            type: 'array',
            items: { type: 'string' },
          },
          subtitlePowerWords: {
            type: 'array',
            items: { type: 'string' },
          },
          captions: {
            type: 'object',
            properties: {
              tiktok: {
                type: 'object',
                properties: {
                  caption: { type: 'string' },
                  hashtags: { type: 'array', items: { type: 'string' } },
                },
                required: ['caption', 'hashtags'],
              },
              instagram: {
                type: 'object',
                properties: {
                  caption: { type: 'string' },
                  hashtags: { type: 'array', items: { type: 'string' } },
                },
                required: ['caption', 'hashtags'],
              },
              facebookReels: {
                type: 'object',
                properties: {
                  caption: { type: 'string' },
                  hashtags: { type: 'array', items: { type: 'string' } },
                },
                required: ['caption', 'hashtags'],
              },
              youtubeShorts: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  hashtags: { type: 'array', items: { type: 'string' } },
                },
                required: ['title', 'description', 'hashtags'],
              },
              twitter: {
                type: 'object',
                properties: {
                  caption: { type: 'string' },
                  hashtags: { type: 'array', items: { type: 'string' } },
                },
                required: ['caption', 'hashtags'],
              },
            },
            required: ['tiktok', 'instagram', 'facebookReels', 'youtubeShorts', 'twitter'],
          },
        },
        required: [
          'id',
          'title',
          'viralScore',
          'startTime',
          'endTime',
          'duration',
          'reasonViral',
          'hookSubtitle',
          'category',
          'suggestedAspectRatio',
          'visualHookTitles',
          'subtitlePowerWords',
          'captions',
        ],
      },
    },
  },
  required: ['videoCoreMessage', 'clips'],
};

const CAPTION_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    caption: { type: 'string' },
    hashtags: { type: 'array', items: { type: 'string' } },
  },
  required: ['caption', 'hashtags'],
};

export async function handleAnalyzeYouTube(
  payload: unknown,
  configOrKey?: string | AiProviderConfig
): Promise<HandlerResult> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { status: 400, body: { error: 'Payload permintaan tidak valid.' } };
  }

  const data = payload as { youtubeUrl?: unknown; title?: unknown };
  const youtubeUrl = typeof data.youtubeUrl === 'string' ? data.youtubeUrl.trim() : '';
  const customTitle =
    typeof data.title === 'string' && data.title.trim().length > 0
      ? data.title.trim().slice(0, 160)
      : '';

  if (!youtubeUrl) {
    return { status: 400, body: { error: 'Tautan YouTube wajib diisi.' } };
  }

  const yId = extractYouTubeId(youtubeUrl);
  if (!yId) {
    return {
      status: 400,
      body: { error: 'Format tautan YouTube tidak valid. Gunakan link youtube.com/watch?v=... atau youtu.be/...' },
    };
  }

  const aiConfig = normalizeConfig(configOrKey);
  if (!hasAnyAiProvider(aiConfig)) {
    return NO_PROVIDER_ERROR;
  }

  const topicLabel = customTitle || '';

  // Opsi 1: Automatically fetch real YouTube metadata + auto-subtitles
  const ytContext = await fetchYouTubeContext(youtubeUrl, topicLabel);
  const resolvedTitle = customTitle || ytContext.title;
  const maxDuration = ytContext.durationSeconds && ytContext.durationSeconds > 15 ? ytContext.durationSeconds : null;

  const userPrompt = ytContext.transcriptText
    ? `Analisis transkrip subtitle asli dari video YouTube berikut:
Judul: "${resolvedTitle}"
Channel: "${ytContext.channelName}"
${maxDuration ? `Durasi Total Video: ${maxDuration} detik` : ''}

TRANSKRIP BER-TIMESTAMP:
${ytContext.transcriptText}

Tugas:
1. Ringkas videoCoreMessage dalam 1 kalimat padat.
2. Pilih 3 segmen paling potensial viral (durasi 20-55 detik per klip, startTime dan endTime dalam angka detik yang benar-benar ada di dalam transkrip di atas${maxDuration ? ` dan tidak melebihi ${maxDuration} detik` : ''}).
3. Terapkan aturan hook 3 detik pertama (mulai langsung dari pernyataan kuat, jangan filler).
4. Untuk setiap klip, sertakan:
   - visualHookTitles: 3 variasi judul visual singkat (maks 5-7 kata).
   - subtitlePowerWords: 3-5 kata kunci berdampak tinggi dari segmen tersebut.
   - hookSubtitle: kutipan kalimat inti dari segmen tersebut.
   - suggestedAspectRatio: "9:16"
   - category: salah satu dari "Kontroversi", "Tips Praktis", "Debat Seru", "Humor", "Inspiratif", "Rahasia".
   - captions lengkap untuk tiktok, instagram, facebookReels, youtubeShorts, dan twitter tanpa emoji.`
    : `Video YouTube berikut tidak memiliki subtitle publik yang bisa diunduh otomatis. Buat 3 usulan segmen konsep video pendek (durasi 25-55 detik${maxDuration ? `, startTime dan endTime dalam rentang 0-${maxDuration} detik` : ''}) dengan skor viral 85-99 berdasarkan judul dan channel video:
Judul: "${resolvedTitle}"
Channel: "${ytContext.channelName}"
ID: "${yId}"

Pastikan:
- videoCoreMessage berisi 1 kalimat ringkasan topik video.
- suggestedAspectRatio bernilai "9:16".
- category salah satu dari: "Kontroversi", "Tips Praktis", "Debat Seru", "Humor", "Inspiratif", "Rahasia".
- visualHookTitles berisi 3 variasi judul singkat (maks 5-7 kata).
- subtitlePowerWords berisi 3-5 kata kunci berdampak dari hookSubtitle.
- Sertakan caption lengkap untuk tiktok, instagram, facebookReels, youtubeShorts, dan twitter tanpa emoji.`;

  try {
    const { rawText } = await generateStructuredJson({
      config: aiConfig,
      systemInstruction:
        'Kamu adalah produser konten video pendek Indonesia spesialis TikTok, Instagram Reels, Facebook Reels, YouTube Shorts, dan X. Balas hanya dalam Bahasa Indonesia yang tajam, natural, dan profesional. Dilarang keras menggunakan emoji apa pun dalam seluruh respons.',
      userPrompt,
      schema: CLIPS_RESPONSE_SCHEMA,
    });
    if (!rawText) {
      return {
        status: 502,
        body: { error: 'AI tidak mengembalikan hasil analisis. Silakan coba lagi.' },
      };
    }

    const parsed = JSON.parse(rawText) as {
      videoCoreMessage?: unknown;
      clips?: unknown;
    };
    const rawClips = Array.isArray(parsed) ? parsed : parsed?.clips;
    if (!Array.isArray(rawClips) || rawClips.length === 0) {
      return {
        status: 502,
        body: { error: 'Format hasil analisis AI tidak valid. Silakan coba lagi.' },
      };
    }

    const normalizeHashtags = (tags: unknown): string[] => {
      if (!Array.isArray(tags)) return [];
      return tags
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .map((t) => {
          const cleaned = stripEmojis(t).replace(/\s+/g, '');
          return cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
        });
    };

    const normalizedClips = rawClips.slice(0, 5).map((clip: Record<string, unknown>, idx: number) => {
      let startTime = Math.max(0, Math.round(Number(clip.startTime) || 15 + idx * 45));
      let rawEnd = Math.round(Number(clip.endTime) || startTime + 40);
      if (maxDuration) {
        startTime = Math.min(startTime, Math.max(0, maxDuration - 20));
        rawEnd = Math.min(rawEnd, maxDuration);
      }
      const endTime = rawEnd > startTime + 5 ? rawEnd : Math.min(startTime + 40, maxDuration ?? startTime + 40);
      const duration = Math.max(5, endTime - startTime);
      const score = Math.min(99, Math.max(70, Math.round(Number(clip.viralScore) || 88)));
      const captions = (clip.captions && typeof clip.captions === 'object' ? clip.captions : {}) as Record<string, Record<string, unknown>>;

      const visualHookTitles = Array.isArray(clip.visualHookTitles)
        ? clip.visualHookTitles
            .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            .slice(0, 3)
            .map((t) => stripEmojis(t))
        : [];

      const subtitlePowerWords = Array.isArray(clip.subtitlePowerWords)
        ? clip.subtitlePowerWords
            .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
            .slice(0, 5)
            .map((w) => stripEmojis(w))
        : [];

      const normalizedCaptions = {
        tiktok: { ...(captions.tiktok || {}), hashtags: normalizeHashtags(captions.tiktok?.hashtags) },
        instagram: { ...(captions.instagram || {}), hashtags: normalizeHashtags(captions.instagram?.hashtags) },
        facebookReels: { ...(captions.facebookReels || {}), hashtags: normalizeHashtags(captions.facebookReels?.hashtags) },
        youtubeShorts: { ...(captions.youtubeShorts || {}), hashtags: normalizeHashtags(captions.youtubeShorts?.hashtags) },
        twitter: { ...(captions.twitter || {}), hashtags: normalizeHashtags(captions.twitter?.hashtags) },
      };

      return sanitizeDeep({
        ...clip,
        id: typeof clip.id === 'string' && clip.id.trim() ? clip.id : `ai-clip-${Date.now()}-${idx + 1}`,
        videoId: yId,
        viralScore: score,
        startTime,
        endTime,
        duration,
        suggestedAspectRatio: '9:16',
        visualHookTitles,
        activeHookTitle: visualHookTitles[0] || undefined,
        subtitlePowerWords,
        captions: normalizedCaptions,
      });
    });

    const coreMessage =
      typeof parsed?.videoCoreMessage === 'string' && parsed.videoCoreMessage.trim()
        ? stripEmojis(parsed.videoCoreMessage)
        : '';

    return {
      status: 200,
      body: {
        success: true,
        youtubeId: yId,
        title: resolvedTitle,
        channelName: ytContext.channelName,
        durationSeconds: ytContext.durationSeconds,
        analysisSource: ytContext.source,
        subtitleLanguage: ytContext.subtitleLanguage,
        videoCoreMessage: coreMessage,
        clips: normalizedClips,
      },
    };
  } catch (err) {
    console.error('AI analyze error:', err);
    return mapAiProviderError(err);
  }
}

export async function handleGenerateCaption(
  payload: unknown,
  configOrKey?: string | AiProviderConfig
): Promise<HandlerResult> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { status: 400, body: { error: 'Payload permintaan tidak valid.' } };
  }

  const data = payload as { clipTitle?: unknown; tone?: unknown; platform?: unknown };
  const clipTitle = typeof data.clipTitle === 'string' ? data.clipTitle.trim().slice(0, 200) : '';
  if (!clipTitle) {
    return { status: 400, body: { error: 'Judul cuplikan wajib diisi untuk membuat caption.' } };
  }

  const toneInput = typeof data.tone === 'string' ? data.tone : 'humoris';
  const tone = (ALLOWED_TONES as readonly string[]).includes(toneInput) ? toneInput : 'humoris';

  const platformInput = typeof data.platform === 'string' ? data.platform : 'tiktok';
  const platform = (ALLOWED_PLATFORMS as readonly string[]).includes(platformInput) ? platformInput : 'tiktok';

  const aiConfig = normalizeConfig(configOrKey);
  if (!hasAnyAiProvider(aiConfig)) {
    return NO_PROVIDER_ERROR;
  }

  try {
    const { rawText } = await generateStructuredJson({
      config: aiConfig,
      systemInstruction:
        'Kamu adalah copywriter media sosial Indonesia profesional. Buat caption yang engaging dengan panggilan diskusi alami. Dilarang keras menggunakan emoji apa pun.',
      userPrompt: `Buatkan 1 caption Bahasa Indonesia bernada "${tone}" untuk platform ${platform} berdasarkan cuplikan video berjudul: "${clipTitle}". Sertakan tepat 5 hashtag relevan diawali tanda #. Tanpa emoji.`,
      schema: CAPTION_RESPONSE_SCHEMA,
    });
    if (!rawText) {
      return { status: 502, body: { error: 'AI tidak mengembalikan caption. Silakan coba lagi.' } };
    }

    const parsed = JSON.parse(rawText) as { caption?: unknown; hashtags?: unknown };
    if (typeof parsed.caption !== 'string' || !Array.isArray(parsed.hashtags)) {
      return { status: 502, body: { error: 'Format caption AI tidak valid. Silakan coba lagi.' } };
    }

    const cleanHashtags = parsed.hashtags
      .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      .slice(0, 6)
      .map((t) => {
        const cleaned = stripEmojis(t).replace(/\s+/g, '');
        return cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
      });

    return {
      status: 200,
      body: {
        caption: stripEmojis(parsed.caption),
        hashtags: cleanHashtags,
      },
    };
  } catch (err) {
    console.error('AI caption error:', err);
    return mapAiProviderError(err);
  }
}

const TRANSCRIPT_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    video_core_message: { type: 'string' },
    clips: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          clip_number: { type: 'integer' },
          start_time: { type: 'string' },
          end_time: { type: 'string' },
          retention_reason: { type: 'string' },
          visual_hook_titles: {
            type: 'array',
            items: { type: 'string' },
          },
          subtitle_power_words: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: [
          'clip_number',
          'start_time',
          'end_time',
          'retention_reason',
          'visual_hook_titles',
          'subtitle_power_words',
        ],
      },
    },
  },
  required: ['video_core_message', 'clips'],
};

function parseTimestampSeconds(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.round(value);
  }
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.max(0, Math.round(Number(trimmed)));
  }
  const parts = trimmed.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 3) {
    return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }
  if (parts.length === 2) {
    return Math.round(parts[0] * 60 + parts[1]);
  }
  return null;
}

function formatHHMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export async function handleAnalyzeTranscript(
  payload: unknown,
  configOrKey?: string | AiProviderConfig
): Promise<HandlerResult> {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { status: 400, body: { error: 'Payload permintaan tidak valid.' } };
  }

  const data = payload as { transcript?: unknown };
  const transcript = typeof data.transcript === 'string' ? data.transcript.trim() : '';

  if (transcript.length < 40) {
    return {
      status: 400,
      body: { error: 'Transkrip terlalu pendek. Tempel minimal 40 karakter teks transkrip video.' },
    };
  }

  if (transcript.length > 120000) {
    return {
      status: 400,
      body: { error: 'Transkrip terlalu panjang (maksimal 120.000 karakter).' },
    };
  }

  const aiConfig = normalizeConfig(configOrKey);
  if (!hasAnyAiProvider(aiConfig)) {
    return NO_PROVIDER_ERROR;
  }

  const systemInstruction = `You are an expert Short-Form Video Strategist and Master Video Editor specializing in YouTube Shorts, TikTok, and Instagram Reels.

Your task is to analyze the transcript of a long-form video provided by the user and identify the top 3 most viral-worthy segments to be clipped. Since this is the creator's own content, preserve the core message while maximizing viewer retention.

RULES FOR CLIP SELECTION:
1. Optimal Length: Each clip must be strictly between 20 and 55 seconds.
2. The 3-Second Rule: Every clip MUST start with a strong hook, controversial statement, surprising fact, or high-emotion moment. Never start with filler words ("So...", "Um...", "Jadi...", "Ehm...") or slow build-ups.
3. Standalone Narrative: Each clip must make complete sense without watching the original video, with a clear beginning, middle, and end (or a strong cliffhanger).
4. Pacing: Avoid segments with long pauses or slow explanations.

OUTPUT REQUIREMENTS:
- Respond in the same language as the transcript.
- video_core_message: 1 concise sentence summarizing the main value of the video.
- Exactly 3 clips ordered by strongest retention potential.
- start_time and end_time in strict HH:MM:SS format.
- retention_reason: brief explanation of why this clip retains viewers.
- visual_hook_titles: exactly 3 short, punchy variations (max 5-7 words each) suitable for burning onto the top/center of the video.
- subtitle_power_words: 3 to 5 exact impactful words taken from the transcript segment to highlight in dynamic subtitles.
- STRICT PROJECT RULE: Do NOT use any emojis anywhere in the JSON output.`;

  try {
    const { rawText } = await generateStructuredJson({
      config: aiConfig,
      systemInstruction,
      userPrompt: `Analyze this long-form video transcript and return ONLY valid JSON matching the schema:\n\n${transcript}`,
      schema: TRANSCRIPT_ANALYSIS_SCHEMA,
    });
    if (!rawText) {
      return { status: 502, body: { error: 'AI tidak mengembalikan hasil analisis transkrip.' } };
    }

    const parsed = JSON.parse(rawText) as {
      video_core_message?: unknown;
      clips?: unknown;
    };

    if (typeof parsed.video_core_message !== 'string' || !Array.isArray(parsed.clips) || parsed.clips.length === 0) {
      return { status: 502, body: { error: 'Format hasil analisis transkrip tidak valid.' } };
    }

    const normalizedClips = parsed.clips.slice(0, 3).map((item, idx) => {
      const c = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const startSec = parseTimestampSeconds(c.start_time) ?? idx * 60;
      let endSec = parseTimestampSeconds(c.end_time) ?? startSec + 35;
      if (endSec - startSec < 20) endSec = startSec + 35;
      if (endSec - startSec > 55) endSec = startSec + 55;

      const hookTitles = Array.isArray(c.visual_hook_titles)
        ? c.visual_hook_titles
            .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            .slice(0, 3)
            .map((t) => stripEmojis(t))
        : [];

      const powerWords = Array.isArray(c.subtitle_power_words)
        ? c.subtitle_power_words
            .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
            .slice(0, 5)
            .map((w) => stripEmojis(w))
        : [];

      return {
        clip_number: idx + 1,
        start_time: formatHHMMSS(startSec),
        end_time: formatHHMMSS(endSec),
        retention_reason: typeof c.retention_reason === 'string' ? stripEmojis(c.retention_reason) : '',
        visual_hook_titles: hookTitles,
        subtitle_power_words: powerWords,
      };
    });

    return {
      status: 200,
      body: {
        video_core_message: stripEmojis(parsed.video_core_message),
        clips: normalizedClips,
      },
    };
  } catch (err) {
    console.error('AI transcript analysis error:', err);
    return mapAiProviderError(err);
  }
}
