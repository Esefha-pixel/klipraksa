import { extractYouTubeId } from './handlers';

export interface YouTubeContextResult {
  videoId: string;
  title: string;
  channelName: string;
  durationSeconds: number | null;
  transcriptText: string | null;
  subtitleLanguage: string | null;
  source: 'youtube_subtitle' | 'metadata_only';
}

const EMOJI_REGEX = /\p{Extended_Pictographic}/gu;

function stripEmojis(text: string): string {
  return text
    .replace(EMOJI_REGEX, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function formatHHMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function isAllowedYouTubeAssetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'www.youtube.com' ||
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host.endsWith('.googlevideo.com')
    );
  } catch {
    return false;
  }
}

function parseTimedTextXml(xml: string): string | null {
  const lines: string[] = [];

  // Format 1: <p t="ms" d="ms">...</p> (timedtext format="3")
  const pMatches = xml.matchAll(/<p\b[^>]*\bt="(\d+)"[^>]*>([\s\S]*?)<\/p>/g);
  for (const match of pMatches) {
    const ms = Number(match[1]);
    if (!Number.isFinite(ms)) continue;
    const rawText = match[2]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const cleaned = stripEmojis(decodeHtmlEntities(rawText));
    if (cleaned && !/^\[.*\]$/.test(cleaned)) {
      lines.push(`[${formatHHMMSS(ms / 1000)}] ${cleaned}`);
    }
  }

  // Format 2: <text start="sec" dur="sec">...</text>
  if (lines.length === 0) {
    const textMatches = xml.matchAll(/<text\b[^>]*\bstart="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g);
    for (const match of textMatches) {
      const sec = Number(match[1]);
      if (!Number.isFinite(sec)) continue;
      const rawText = match[2]
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const cleaned = stripEmojis(decodeHtmlEntities(rawText));
      if (cleaned) {
        lines.push(`[${formatHHMMSS(sec)}] ${cleaned}`);
      }
    }
  }

  if (lines.length === 0) return null;

  // Keep transcript within safe token budget (max 60,000 chars)
  const joined = lines.join('\n');
  return joined.length > 60000 ? joined.slice(0, 60000) : joined;
}

async function fetchOEmbedMetadata(videoId: string): Promise<{ title?: string; authorName?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&format=json`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return {};
    const data = (await res.json()) as { title?: unknown; author_name?: unknown };
    return {
      title: typeof data.title === 'string' ? stripEmojis(data.title) : undefined,
      authorName: typeof data.author_name === 'string' ? stripEmojis(data.author_name) : undefined,
    };
  } catch {
    return {};
  }
}

export async function fetchYouTubeContext(rawUrl: string, customTitle?: string): Promise<YouTubeContextResult> {
  const videoId = extractYouTubeId(rawUrl);
  if (!videoId) {
    throw new Error('Format tautan YouTube tidak valid.');
  }

  let title = customTitle?.trim() ? stripEmojis(customTitle.trim()) : '';
  let channelName = 'YouTube Creator';
  let durationSeconds: number | null = null;
  let transcriptText: string | null = null;
  let subtitleLanguage: string | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const playerRes = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoId,
        context: {
          client: {
            clientName: 'ANDROID',
            clientVersion: '20.10.38',
          },
        },
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (playerRes.ok) {
      const playerJson = (await playerRes.json()) as {
        videoDetails?: {
          title?: unknown;
          author?: unknown;
          lengthSeconds?: unknown;
        };
        captions?: {
          playerCaptionsTracklistRenderer?: {
            captionTracks?: Array<{
              baseUrl?: string;
              languageCode?: string;
              kind?: string;
            }>;
          };
        };
      };

      if (!title && typeof playerJson.videoDetails?.title === 'string') {
        title = stripEmojis(playerJson.videoDetails.title);
      }
      if (typeof playerJson.videoDetails?.author === 'string' && playerJson.videoDetails.author.trim()) {
        channelName = stripEmojis(playerJson.videoDetails.author);
      }
      const len = Number(playerJson.videoDetails?.lengthSeconds);
      if (Number.isFinite(len) && len > 0) {
        durationSeconds = Math.round(len);
      }

      const tracks = playerJson.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      if (tracks.length > 0) {
        // Prefer Indonesian ('id'), then English ('en'), otherwise first available track
        const preferred =
          tracks.find((t) => t.languageCode === 'id') ||
          tracks.find((t) => t.languageCode?.startsWith('id')) ||
          tracks.find((t) => t.languageCode === 'en') ||
          tracks.find((t) => t.languageCode?.startsWith('en')) ||
          tracks[0];

        if (preferred?.baseUrl && isAllowedYouTubeAssetUrl(preferred.baseUrl)) {
          const capController = new AbortController();
          const capTimer = setTimeout(() => capController.abort(), 8000);
          const capRes = await fetch(preferred.baseUrl, { signal: capController.signal });
          clearTimeout(capTimer);
          if (capRes.ok) {
            const xml = await capRes.text();
            const parsedTranscript = parseTimedTextXml(xml);
            if (parsedTranscript && parsedTranscript.length >= 40) {
              transcriptText = parsedTranscript;
              subtitleLanguage = preferred.languageCode || 'auto';
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn('YouTube player metadata/subtitle fetch fallback:', err);
  }

  // Fallback to official oEmbed for accurate title & channel name if needed
  if (!title || channelName === 'YouTube Creator') {
    const oembed = await fetchOEmbedMetadata(videoId);
    if (!title && oembed.title) {
      title = oembed.title;
    }
    if (channelName === 'YouTube Creator' && oembed.authorName) {
      channelName = oembed.authorName;
    }
  }

  return {
    videoId,
    title: title || `Video YouTube (${videoId})`,
    channelName,
    durationSeconds,
    transcriptText,
    subtitleLanguage,
    source: transcriptText ? 'youtube_subtitle' : 'metadata_only',
  };
}
