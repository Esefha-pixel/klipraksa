export type AspectRatio = '9:16' | '16:9' | '1:1';

export type WatermarkPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center-left'
  | 'center'
  | 'center-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type WatermarkStyle =
  | 'glass' // Semi-transparent dark pill with blur
  | 'neon' // High-contrast bright colored outline
  | 'minimal' // Clean text without box
  | 'verified' // Handle with verified checkmark badge
  | 'social-tag'; // With social platform icon

export type WatermarkConfig = {
  text: string;
  position: WatermarkPosition;
  scale: number; // 50 to 150
  opacity: number; // 10 to 100
  style: WatermarkStyle;
  textColor: string;
  backgroundColor: string;
  showIcon: boolean;
  platformIcon: 'tiktok' | 'instagram' | 'facebook' | 'youtube' | 'all';
};

export interface ViralClip {
  id: string;
  videoId: string;
  title: string; // Viral hook title
  viralScore: number; // 1 to 100
  startTime: number; // in seconds
  endTime: number; // in seconds
  duration: number; // in seconds
  reasonViral: string; // AI explanation of why it is viral
  hookSubtitle: string; // Sample hook quote in clip
  category: 'Humor' | 'Kontroversi' | 'Inspiratif' | 'Rahasia' | 'Debat Seru' | 'Tips Praktis';
  suggestedAspectRatio: AspectRatio;
  visualHookTitles?: string[];
  activeHookTitle?: string;
  subtitlePowerWords?: string[];
  captions: {
    tiktok: {
      caption: string;
      hashtags: string[];
    };
    instagram: {
      caption: string;
      hashtags: string[];
    };
    facebookReels?: {
      caption: string;
      hashtags: string[];
    };
    youtubeShorts: {
      title: string;
      description: string;
      hashtags: string[];
    };
    twitter: {
      caption: string;
      hashtags: string[];
    };
  };
}

export interface TranscriptClipOutput {
  clip_number: number;
  start_time: string;
  end_time: string;
  retention_reason: string;
  visual_hook_titles: string[];
  subtitle_power_words: string[];
}

export interface TranscriptAnalysisResult {
  video_core_message: string;
  clips: TranscriptClipOutput[];
}

export interface YouTubeVideo {
  id: string;
  youtubeId: string;
  title: string;
  channelName: string;
  channelAvatar: string;
  duration: string; // e.g. "48:15"
  durationSeconds: number;
  category: string;
  views: string;
  publishedAt: string;
  thumbnailUrl: string;
  analysisSource?: 'youtube_subtitle' | 'metadata_only' | 'manual_transcript';
  subtitleLanguage?: string | null;
  defaultClips: ViralClip[];
}

export type SocialPlatform = 'tiktok' | 'instagram' | 'facebookReels' | 'youtubeShorts' | 'twitter';

export interface SocialAccount {
  id: SocialPlatform;
  name: string;
  username: string;
  avatarUrl: string;
  connected: boolean;
  followers: string;
  platformName: string;
}

export interface PublishRecord {
  id: string;
  clipId: string;
  clipTitle: string;
  videoThumbnail: string;
  platforms: SocialPlatform[];
  publishedAt: string;
  status: 'published' | 'scheduled';
  scheduledTime?: string;
  watermarkText: string;
  shareLinks: {
    platform: SocialPlatform;
    url: string;
  }[];
  predictedViews: string;
}
