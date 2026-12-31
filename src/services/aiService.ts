import { ViralClip, TranscriptAnalysisResult } from '../types/clipper';

async function parseErrorMessage(response: Response, fallbackMessage: string): Promise<string> {
  try {
    const data = await response.json();
    if (data && typeof data.error === 'string' && data.error.trim()) {
      return data.error.trim();
    }
  } catch {
    // Ignore non-JSON error responses
  }
  return fallbackMessage;
}

export function parseTimestampToSeconds(value: string | number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }
  const trimmed = String(value || '').trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.max(0, Math.round(Number(trimmed)));
  }
  const parts = trimmed.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 3) {
    return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }
  if (parts.length === 2) {
    return Math.round(parts[0] * 60 + parts[1]);
  }
  return 0;
}

export function extractClientYouTubeId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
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

export async function analyzeYouTubeVideo(youtubeUrl: string, title?: string): Promise<{
  success: boolean;
  youtubeId: string;
  title: string;
  channelName?: string;
  durationSeconds?: number | null;
  analysisSource?: 'youtube_subtitle' | 'metadata_only';
  subtitleLanguage?: string | null;
  videoCoreMessage?: string;
  clips: ViralClip[];
}> {
  const response = await fetch('/api/analyze-youtube', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ youtubeUrl, title }),
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      'Gagal menganalisis video YouTube. Silakan coba lagi.'
    );
    throw new Error(message);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.clips) || data.clips.length === 0) {
    throw new Error('Server tidak mengembalikan daftar cuplikan yang valid.');
  }

  return data;
}

export async function analyzeTranscript(transcript: string): Promise<TranscriptAnalysisResult> {
  const response = await fetch('/api/analyze-transcript', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ transcript }),
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      'Gagal menganalisis transkrip video. Silakan coba lagi.'
    );
    throw new Error(message);
  }

  const data = (await response.json()) as TranscriptAnalysisResult;
  if (!data || typeof data.video_core_message !== 'string' || !Array.isArray(data.clips) || data.clips.length === 0) {
    throw new Error('Format hasil analisis transkrip tidak valid.');
  }

  return data;
}

export async function generateAICaption(
  clipTitle: string,
  tone: string,
  platform: string
): Promise<{
  caption: string;
  hashtags: string[];
}> {
  const response = await fetch('/api/generate-captions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ clipTitle, tone, platform }),
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      'Gagal membuat variasi caption AI. Silakan coba lagi.'
    );
    throw new Error(message);
  }

  const data = await response.json();
  if (!data || typeof data.caption !== 'string' || !Array.isArray(data.hashtags)) {
    throw new Error('Server tidak mengembalikan format caption yang valid.');
  }

  return data;
}
