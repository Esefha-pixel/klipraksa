'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Header, WorkspaceCategory } from './Header';
import { YouTubeInputPanel } from './YouTubeInputPanel';
import { ClipPlayerWithWatermark } from './ClipPlayerWithWatermark';
import { WatermarkEditorPanel } from './WatermarkEditorPanel';
import { SocialPublisherPanel } from './SocialPublisherPanel';
import { TrimmerModal } from './TrimmerModal';
import { SocialConnectModal } from './SocialConnectModal';
import { PublishHistoryModal } from './PublishHistoryModal';
import { GuideModal } from './GuideModal';
import { ViralClipLogo } from './ViralClipLogo';

import {
  YouTubeVideo,
  ViralClip,
  WatermarkConfig,
  AspectRatio,
  SocialAccount,
  SocialPlatform,
  PublishRecord,
} from '../types/clipper';
import { INITIAL_CONNECTED_ACCOUNTS, DEFAULT_WATERMARK_CONFIG } from '../data/defaults';
import {
  analyzeYouTubeVideo,
  analyzeTranscript,
  parseTimestampToSeconds,
  extractClientYouTubeId,
} from '../services/aiService';
import creatorAvatar from '../assets/images/creator_studio_avatar_1798700665419.jpg';
import studioBackdrop from '../assets/images/studio_editing_backdrop_1798700665128.jpg';
import { Video, Type, Share2, Layers } from 'lucide-react';

function formatDurationLabel(seconds?: number): string {
  if (!seconds || seconds <= 0) return 'Analisis AI';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs.toString().padStart(2, '0')}d`;
}

export const ClipperWorkspace: React.FC = () => {
  const [currentVideo, setCurrentVideo] = useState<YouTubeVideo | null>(null);
  const [clips, setClips] = useState<ViralClip[]>([]);
  const [selectedClip, setSelectedClip] = useState<ViralClip | null>(null);

  const [watermark, setWatermark] = useState<WatermarkConfig>(DEFAULT_WATERMARK_CONFIG);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [showSubtitleOverlay, setShowSubtitleOverlay] = useState<boolean>(true);

  const [accounts, setAccounts] = useState<SocialAccount[]>(INITIAL_CONNECTED_ACCOUNTS);
  const [publishHistory, setPublishHistory] = useState<PublishRecord[]>([]);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string>('');
  const [videoCoreMessage, setVideoCoreMessage] = useState<string>('');
  const [rawTranscriptJson, setRawTranscriptJson] = useState<string>('');

  const [workspaceCategory, setWorkspaceCategory] = useState<WorkspaceCategory>('all');
  const [activeTab, setActiveTab] = useState<'clips' | 'preview' | 'watermark' | 'publish'>('clips');

  // Modals state
  const [trimmingClip, setTrimmingClip] = useState<ViralClip | null>(null);
  const [showSocialModal, setShowSocialModal] = useState<boolean>(false);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  const handleAnalyzeUrl = async (url: string, title?: string) => {
    setIsAnalyzing(true);
    setAnalysisError('');
    setVideoCoreMessage('');
    setRawTranscriptJson('');
    try {
      const res = await analyzeYouTubeVideo(url, title);
      if (res && res.clips && res.clips.length > 0) {
        const durationSec = res.durationSeconds && res.durationSeconds > 0 ? res.durationSeconds : 1800;
        const newVideo: YouTubeVideo = {
          id: `custom-${Date.now()}`,
          youtubeId: res.youtubeId,
          title: res.title,
          channelName: res.channelName || 'YouTube Creator',
          channelAvatar: creatorAvatar.src,
          duration: formatDurationLabel(res.durationSeconds),
          durationSeconds: durationSec,
          category: 'Analisis AI',
          views: 'Baru Dianalisis',
          publishedAt: 'Baru Saja',
          thumbnailUrl: `https://i.ytimg.com/vi/${res.youtubeId}/hqdefault.jpg`,
          analysisSource: res.analysisSource,
          subtitleLanguage: res.subtitleLanguage,
          defaultClips: res.clips,
        };
        setCurrentVideo(newVideo);
        setClips(res.clips);
        setSelectedClip(res.clips[0]);
        if (res.videoCoreMessage) {
          setVideoCoreMessage(res.videoCoreMessage);
        }
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Gagal menganalisis tautan YouTube.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeTranscript = async (transcript: string, youtubeUrl?: string, title?: string) => {
    setIsAnalyzing(true);
    setAnalysisError('');
    try {
      const res = await analyzeTranscript(transcript);
      const parsedId = youtubeUrl ? extractClientYouTubeId(youtubeUrl) : null;
      const targetYoutubeId = parsedId || currentVideo?.youtubeId || '';
      const targetTitle = title || currentVideo?.title || 'Analisis Transkrip Video';

      const mappedClips: ViralClip[] = res.clips.map((c, idx) => {
        const startSec = parseTimestampToSeconds(c.start_time);
        const endSecRaw = parseTimestampToSeconds(c.end_time);
        const endSec = endSecRaw > startSec ? endSecRaw : startSec + 35;
        const duration = endSec - startSec;
        const primaryHook = c.visual_hook_titles[0] || `Cuplikan Viral #${c.clip_number}`;
        const score = Math.max(85, 97 - idx * 3);

        return {
          id: `transcript-clip-${Date.now()}-${c.clip_number}`,
          videoId: targetYoutubeId || 'manual-transcript',
          title: primaryHook,
          viralScore: score,
          startTime: startSec,
          endTime: endSec,
          duration,
          reasonViral: c.retention_reason,
          hookSubtitle:
            c.subtitle_power_words.length > 0
              ? `${primaryHook} — ${c.subtitle_power_words.join(' · ')}`
              : primaryHook,
          category: idx === 0 ? 'Kontroversi' : idx === 1 ? 'Rahasia' : 'Tips Praktis',
          suggestedAspectRatio: '9:16',
          visualHookTitles: c.visual_hook_titles,
          activeHookTitle: primaryHook,
          subtitlePowerWords: c.subtitle_power_words,
          captions: {
            tiktok: {
              caption: `${primaryHook}. ${c.retention_reason}`,
              hashtags: ['#FYP', '#Shorts', '#ViralIndonesia', '#Clipper'],
            },
            instagram: {
              caption: `${primaryHook}. ${res.video_core_message}`,
              hashtags: ['#ReelsIndonesia', '#Viral', '#KontenPendek'],
            },
            facebookReels: {
              caption: `${primaryHook}. ${c.retention_reason}`,
              hashtags: ['#FBReels', '#VideoPendek', '#ViralIndonesia'],
            },
            youtubeShorts: {
              title: `${primaryHook} #shorts`,
              description: `${res.video_core_message} (${c.start_time} - ${c.end_time})`,
              hashtags: ['#Shorts', '#Viral', '#Indonesia'],
            },
            twitter: {
              caption: `${primaryHook}. ${res.video_core_message}`,
              hashtags: ['#VideoPendek', '#Viral'],
            },
          },
        };
      });

      const newVideo: YouTubeVideo = {
        id: `transcript-${Date.now()}`,
        youtubeId: targetYoutubeId,
        title: targetTitle,
        channelName: currentVideo?.channelName || 'Transkrip Manual',
        channelAvatar: currentVideo?.channelAvatar || creatorAvatar.src,
        duration: '20–55d',
        durationSeconds: 1800,
        category: 'Transkrip AI',
        views: 'Analisis Baru',
        publishedAt: 'Baru Saja',
        thumbnailUrl: targetYoutubeId
          ? `https://i.ytimg.com/vi/${targetYoutubeId}/hqdefault.jpg`
          : studioBackdrop.src,
        analysisSource: 'manual_transcript',
        defaultClips: mappedClips,
      };

      setVideoCoreMessage(res.video_core_message);
      setRawTranscriptJson(JSON.stringify(res, null, 2));
      setCurrentVideo(newVideo);
      setClips(mappedClips);
      setSelectedClip(mappedClips[0] || null);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Gagal menganalisis transkrip video.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectHookTitle = (clipId: string, hookTitle: string) => {
    setClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, activeHookTitle: hookTitle } : c))
    );
    setSelectedClip((prev) =>
      prev && prev.id === clipId ? { ...prev, activeHookTitle: hookTitle } : prev
    );
  };

  const handleSaveTrim = (updatedClip: ViralClip) => {
    setClips(clips.map((c) => (c.id === updatedClip.id ? updatedClip : c)));
    if (selectedClip?.id === updatedClip.id) {
      setSelectedClip(updatedClip);
    }
  };

  const handleToggleAccount = (id: SocialPlatform) => {
    setAccounts(
      accounts.map((acc) => (acc.id === id ? { ...acc, connected: !acc.connected } : acc))
    );
  };

  const handlePublishRecord = (record: Omit<PublishRecord, 'id' | 'publishedAt'>) => {
    const newRecord: PublishRecord = {
      ...record,
      id: `pub-${Date.now()}`,
      publishedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };
    setPublishHistory([newRecord, ...publishHistory]);
    setShowHistoryModal(true);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <Header
        connectedAccounts={accounts}
        workspaceCategory={workspaceCategory}
        onSelectCategory={setWorkspaceCategory}
        onOpenSocialModal={() => setShowSocialModal(true)}
        onOpenGuideModal={() => setShowGuideModal(true)}
        onOpenHistoryModal={() => setShowHistoryModal(true)}
        publishedCount={publishHistory.length}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-5">
        {/* Compact Editorial Studio Intro Strip */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-zinc-800/80"
        >
          <div className="flex items-center gap-4">
            <ViralClipLogo size="lg" animateIdle />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50 text-balance">
                Studio Pemotong Video Pendek AI
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                01. Ekstrak Subtitle YouTube · 02. Atur Zona Aman &amp; Watermark · 03. Susun Caption Multi-Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-zinc-400 font-mono tabular-nums shrink-0">
            <span>{clips.length} Segmen Aktif</span>
            <span aria-hidden="true">·</span>
            <span>{aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="lg:hidden text-amber-300 hover:underline font-sans font-medium"
            >
              Panduan FYP
            </button>
          </div>
        </motion.div>

        {/* Mobile Workspace Tab Bar */}
        <div className="lg:hidden flex items-center justify-between p-1 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('clips')}
            className={`flex-1 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'clips' ? 'bg-zinc-800 text-zinc-50 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Riset</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex-1 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'preview' ? 'bg-zinc-800 text-zinc-50 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('watermark')}
            className={`flex-1 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'watermark' ? 'bg-zinc-800 text-zinc-50 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Merek</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('publish')}
            className={`flex-1 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'publish' ? 'bg-zinc-800 text-zinc-50 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Unggah</span>
          </button>
        </div>

        {/* Categorized 12-Column Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-stretch">
          {(workspaceCategory === 'all' || workspaceCategory === 'research') && (
            <div
              className={`${
                workspaceCategory === 'research'
                  ? 'lg:col-span-12 max-w-4xl mx-auto w-full'
                  : 'lg:col-span-4'
              } min-h-[680px] ${activeTab !== 'clips' ? 'hidden lg:block' : ''}`}
            >
              <YouTubeInputPanel
                currentVideo={currentVideo}
                clips={clips}
                selectedClip={selectedClip}
                onSelectClip={(clip) => {
                  setSelectedClip(clip);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setActiveTab('preview');
                  }
                }}
                onSelectHookTitle={handleSelectHookTitle}
                onAnalyzeUrl={handleAnalyzeUrl}
                onAnalyzeTranscript={handleAnalyzeTranscript}
                onOpenTrimmer={(clip) => setTrimmingClip(clip)}
                isAnalyzing={isAnalyzing}
                analysisError={analysisError}
                videoCoreMessage={videoCoreMessage}
                rawTranscriptJson={rawTranscriptJson}
              />
            </div>
          )}

          {(workspaceCategory === 'all' || workspaceCategory === 'studio') && (
            <div
              className={`${
                workspaceCategory === 'studio'
                  ? 'lg:col-span-12 grid grid-cols-1 lg:grid-cols-12 gap-5'
                  : 'lg:col-span-5 flex flex-col gap-5'
              } ${activeTab !== 'preview' && activeTab !== 'watermark' ? 'hidden lg:flex' : ''}`}
            >
              <div
                className={`${
                  workspaceCategory === 'studio' ? 'lg:col-span-7 min-h-[580px]' : 'h-[430px]'
                } ${activeTab === 'watermark' ? 'hidden lg:block' : ''}`}
              >
                <ClipPlayerWithWatermark
                  clip={selectedClip}
                  youtubeId={currentVideo?.youtubeId || ''}
                  watermark={watermark}
                  aspectRatio={aspectRatio}
                  onAspectRatioChange={setAspectRatio}
                  showSubtitleOverlay={showSubtitleOverlay}
                  onToggleSubtitle={() => setShowSubtitleOverlay(!showSubtitleOverlay)}
                />
              </div>

              <div
                className={`${
                  workspaceCategory === 'studio' ? 'lg:col-span-5 min-h-[580px]' : 'flex-1 min-h-[320px]'
                } ${activeTab === 'preview' ? 'hidden lg:block' : ''}`}
              >
                <WatermarkEditorPanel watermark={watermark} onChangeWatermark={setWatermark} />
              </div>
            </div>
          )}

          {(workspaceCategory === 'all' || workspaceCategory === 'publish') && (
            <div
              className={`${
                workspaceCategory === 'publish'
                  ? 'lg:col-span-12 max-w-2xl mx-auto w-full'
                  : 'lg:col-span-3'
              } min-h-[680px] ${activeTab !== 'publish' ? 'hidden lg:block' : ''}`}
            >
              <SocialPublisherPanel
                clip={selectedClip}
                accounts={accounts}
                watermarkText={watermark.text}
                videoThumbnail={currentVideo?.thumbnailUrl || ''}
                onPublish={handlePublishRecord}
                onOpenSocialModal={() => setShowSocialModal(true)}
              />
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-zinc-800/80 bg-zinc-950 py-4 px-4 text-center text-xs text-zinc-500">
        <p>Klipraksa © 2026 · Studio Pemotong Video Pendek YouTube</p>
      </footer>

      {trimmingClip && (
        <TrimmerModal
          clip={trimmingClip}
          onClose={() => setTrimmingClip(null)}
          onSaveTrim={handleSaveTrim}
        />
      )}

      {showSocialModal && (
        <SocialConnectModal
          accounts={accounts}
          onToggleAccount={handleToggleAccount}
          onClose={() => setShowSocialModal(false)}
        />
      )}

      {showHistoryModal && (
        <PublishHistoryModal
          records={publishHistory}
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      {showGuideModal && <GuideModal onClose={() => setShowGuideModal(false)} />}
    </div>
  );
};
