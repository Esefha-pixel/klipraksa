'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Share2,
  Sparkles,
  Send,
  Calendar,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { ViralClip, SocialPlatform, SocialAccount, PublishRecord } from '../types/clipper';
import { generateAICaption } from '../services/aiService';
import studioBackdrop from '../assets/images/studio_editing_backdrop_1798700665128.jpg';

interface SocialPublisherPanelProps {
  clip: ViralClip | null;
  accounts: SocialAccount[];
  watermarkText: string;
  videoThumbnail: string;
  onPublish: (record: Omit<PublishRecord, 'id' | 'publishedAt'>) => void;
  onOpenSocialModal: () => void;
}

function getDefaultScheduledTime(): string {
  const target = new Date();
  target.setDate(target.getDate() + 1);
  target.setHours(19, 0, 0, 0);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}T19:00`;
}

export const SocialPublisherPanel: React.FC<SocialPublisherPanelProps> = ({
  clip,
  accounts,
  watermarkText,
  videoThumbnail,
  onPublish,
  onOpenSocialModal,
}) => {
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>(() =>
    accounts.filter((acc) => acc.connected).map((acc) => acc.id)
  );
  const [captionTone, setCaptionTone] = useState<'humoris' | 'kontroversi' | 'edukasi' | 'motivasi'>('humoris');
  const [activeCaption, setActiveCaption] = useState<string>('');
  const [activeHashtags, setActiveHashtags] = useState<string[]>([]);
  const [isGeneratingCaption, setIsGeneratingCaption] = useState<boolean>(false);
  const [captionError, setCaptionError] = useState<string>('');
  const [publishMode, setPublishMode] = useState<'instant' | 'schedule'>('instant');
  const [scheduledTime, setScheduledTime] = useState<string>(getDefaultScheduledTime);
  const [isPosting, setIsPosting] = useState<boolean>(false);
  const [postProgress, setPostProgress] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (clip) {
      const defaultCap = clip.captions.facebookReels || clip.captions.tiktok;
      setActiveCaption(defaultCap.caption);
      setActiveHashtags(defaultCap.hashtags);
      setCaptionError('');
    }
  }, [clip]);

  useEffect(() => {
    const connectedIds = accounts.filter((acc) => acc.connected).map((acc) => acc.id);
    setSelectedPlatforms((prev) => prev.filter((id) => connectedIds.includes(id)));
  }, [accounts]);

  if (!clip) {
    return (
      <section className="flex flex-col items-center justify-center h-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center text-zinc-400">
        <Share2 className="w-7 h-7 mb-3 text-zinc-500" />
        <h3 className="font-display text-sm font-semibold text-zinc-200 mb-1">
          03. Copywriting &amp; Distribusi
        </h3>
        <p className="text-xs max-w-xs leading-relaxed">
          Analisis link YouTube atau transkrip terlebih dahulu, lalu pilih cuplikan untuk menyusun caption AI dan jadwal publikasi.
        </p>
      </section>
    );
  }

  const togglePlatform = (p: SocialPlatform, isConnected: boolean) => {
    if (!isConnected) return;
    if (selectedPlatforms.includes(p)) {
      setSelectedPlatforms(selectedPlatforms.filter((x) => x !== p));
    } else {
      setSelectedPlatforms([...selectedPlatforms, p]);
    }
  };

  const handleGenerateCaption = async () => {
    setIsGeneratingCaption(true);
    setCaptionError('');
    try {
      const res = await generateAICaption(
        clip.title,
        captionTone,
        selectedPlatforms[0] || 'facebookReels'
      );
      setActiveCaption(res.caption);
      setActiveHashtags(res.hashtags);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Gagal membuat variasi caption AI.';
      setCaptionError(message);
    } finally {
      setIsGeneratingCaption(false);
    }
  };

  const handlePublishSubmit = () => {
    const activeConnectedPlatforms = selectedPlatforms.filter((p) =>
      accounts.some((a) => a.id === p && a.connected)
    );
    if (activeConnectedPlatforms.length === 0) return;

    setIsPosting(true);
    setPostProgress('Menyiapkan berkas cuplikan video & watermark...');

    setTimeout(() => {
      setPostProgress('Menyusun payload publikasi (mode simulasi pratinjau)...');
    }, 900);

    setTimeout(() => {
      setPostProgress('Menyimpan riwayat unggahan & tautan demo...');
    }, 1800);

    setTimeout(() => {
      setIsPosting(false);
      setPostProgress('');

      const shareLinks = activeConnectedPlatforms.map((p) => {
        let url = 'https://tiktok.com/@kanal_resmi/video/demo';
        if (p === 'instagram') url = 'https://instagram.com/reels/demo';
        if (p === 'facebookReels') url = 'https://facebook.com/reel/demo';
        if (p === 'youtubeShorts') url = 'https://youtube.com/shorts/demo';
        if (p === 'twitter') url = 'https://x.com/kanal_resmi/status/demo';
        return { platform: p, url };
      });

      onPublish({
        clipId: clip.id,
        clipTitle: clip.title,
        videoThumbnail: videoThumbnail || studioBackdrop.src,
        platforms: activeConnectedPlatforms,
        status: publishMode === 'instant' ? 'published' : 'scheduled',
        scheduledTime: publishMode === 'schedule' ? scheduledTime : undefined,
        watermarkText: watermarkText.trim() || 'Tanpa Watermark',
        shareLinks,
        predictedViews: '125.000 - 350.000 Est. Views',
      });
    }, 2500);
  };

  const handleCopyCaption = () => {
    const fullText = `${activeCaption}\n\n${activeHashtags.join(' ')}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shortFormPlatforms: { id: SocialPlatform; name: string; accent: string }[] = [
    { id: 'tiktok', name: 'TikTok', accent: 'text-rose-400' },
    { id: 'instagram', name: 'IG Reels', accent: 'text-amber-300' },
    { id: 'facebookReels', name: 'FB Reels', accent: 'text-sky-400' },
    { id: 'youtubeShorts', name: 'YT Shorts', accent: 'text-rose-500' },
  ];

  const feedPlatforms: { id: SocialPlatform; name: string; accent: string }[] = [
    { id: 'twitter', name: 'X (Twitter)', accent: 'text-zinc-200' },
  ];

  const renderPlatformButton = (p: { id: SocialPlatform; name: string; accent: string }) => {
    const acc = accounts.find((a) => a.id === p.id);
    const isConnected = Boolean(acc?.connected);
    const isSelected = isConnected && selectedPlatforms.includes(p.id);

    return (
      <button
        key={p.id}
        type="button"
        disabled={!isConnected}
        onClick={() => togglePlatform(p.id, isConnected)}
        title={!isConnected ? 'Hubungkan akun terlebih dahulu di menu Kelola Akun' : undefined}
        className={`p-2.5 rounded-lg border text-left flex items-center justify-between transition-colors duration-150 ${
          !isConnected
            ? 'bg-zinc-950/40 border-zinc-800/60 text-zinc-600 cursor-not-allowed'
            : isSelected
            ? 'bg-zinc-800 border-rose-500/70 text-zinc-50'
            : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:bg-zinc-800/60'
        }`}
      >
        <div className="min-w-0 pr-1">
          <span className={`block font-semibold text-xs truncate ${isConnected ? p.accent : 'text-zinc-600'}`}>
            {p.name}
          </span>
          {!isConnected && <span className="block text-[10px] text-zinc-500">Nonaktif</span>}
        </div>
        {isSelected ? (
          <CheckCircle2 className="w-4 h-4 text-rose-400 shrink-0" />
        ) : (
          <span className="w-3.5 h-3.5 rounded border border-zinc-700 shrink-0" />
        )}
      </button>
    );
  };

  return (
    <section className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-100 tracking-tight">
            03. Copywriting &amp; Distribusi
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Target platform, AI caption &amp; simulasi unggah
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSocialModal}
          className="text-xs text-amber-300 hover:text-amber-200 font-medium whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
        >
          Kelola Akun
        </button>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-5">
        {/* 3A. Target Platform */}
        <div className="space-y-3">
          <span className="block text-xs font-medium text-zinc-300">
            3A. Target Platform
          </span>

          <div className="space-y-1.5">
            <span className="block text-[11px] text-zinc-400">
              Video Vertikal (Short-Form)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {shortFormPlatforms.map(renderPlatformButton)}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] text-zinc-400">
              Feed / Mikroblog
            </span>
            <div className="grid grid-cols-1 gap-2">
              {feedPlatforms.map(renderPlatformButton)}
            </div>
          </div>

          {selectedPlatforms.length === 0 && (
            <p className="text-xs text-amber-300">
              Aktifkan minimal satu akun sosial media untuk menjadwalkan simulasi unggah.
            </p>
          )}
        </div>

        {/* 3B. AI Copywriter */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-200">
              3B. AI Copywriter (Gemini)
            </span>
            <button
              type="button"
              onClick={handleCopyCaption}
              className="text-[11px] flex items-center gap-1 text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            {(['humoris', 'kontroversi', 'edukasi', 'motivasi'] as const).map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => setCaptionTone(tone)}
                className={`flex-1 py-1.5 rounded-md text-[11px] font-medium capitalize transition-colors duration-150 ${
                  captionTone === tone
                    ? 'bg-zinc-800 text-zinc-50'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tone}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={activeCaption}
            onChange={(e) => setActiveCaption(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-400 resize-none leading-relaxed"
            placeholder="Caption otomatis akan muncul di sini..."
          />

          {/* Unboxed clean hashtag display */}
          <p className="text-[11px] font-mono text-zinc-400 leading-relaxed">
            {activeHashtags.join(' ')}
          </p>

          {captionError && (
            <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-800/60 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{captionError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerateCaption}
            disabled={isGeneratingCaption}
            className="w-full py-2 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-medium rounded-lg border border-zinc-700 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {isGeneratingCaption ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>Buat Variasi Caption Baru</span>
          </button>
        </div>

        {/* 3C. Jadwal & Simulasi Unggah */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-3">
          <span className="block text-xs font-medium text-zinc-200">
            3C. Jadwal &amp; Simulasi Unggah
          </span>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPublishMode('instant')}
              className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                publishMode === 'instant'
                  ? 'bg-zinc-800 border-rose-500/70 text-zinc-50'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Sekarang</span>
            </button>
            <button
              type="button"
              onClick={() => setPublishMode('schedule')}
              className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                publishMode === 'schedule'
                  ? 'bg-zinc-800 border-amber-400/70 text-zinc-50'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Jadwalkan</span>
            </button>
          </div>

          {publishMode === 'schedule' && (
            <div className="space-y-1">
              <label htmlFor="schedule-input" className="block text-[11px] text-zinc-400">
                Jam Emas Rekomendasi (19:00–21:00):
              </label>
              <input
                id="schedule-input"
                type="datetime-local"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-xs text-zinc-100 font-mono"
              />
            </div>
          )}

          {isPosting && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Memproses {selectedPlatforms.length} platform...</span>
              </div>
              <p className="text-[11px] text-zinc-400">{postProgress}</p>
            </motion.div>
          )}

          <button
            type="button"
            onClick={handlePublishSubmit}
            disabled={isPosting || selectedPlatforms.length === 0}
            className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-45 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {publishMode === 'instant'
                ? `Simulasi Unggah (${selectedPlatforms.length} Sosmed)`
                : `Jadwalkan Simulasi (${selectedPlatforms.length} Sosmed)`}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
