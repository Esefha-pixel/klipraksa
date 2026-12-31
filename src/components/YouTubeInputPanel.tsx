'use client';

import React, { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Youtube,
  Sparkles,
  Clock,
  Scissors,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  FileText,
  Copy,
  Check,
  Subtitles,
  ArrowRight,
} from 'lucide-react';
import { YouTubeVideo, ViralClip } from '../types/clipper';
import { ViralClipLogo } from './ViralClipLogo';
import studioBackdrop from '../assets/images/studio_editing_backdrop_1798700665128.jpg';

interface YouTubeInputPanelProps {
  currentVideo: YouTubeVideo | null;
  clips: ViralClip[];
  selectedClip: ViralClip | null;
  onSelectClip: (clip: ViralClip) => void;
  onSelectHookTitle: (clipId: string, hookTitle: string) => void;
  onAnalyzeUrl: (url: string, title?: string) => Promise<void>;
  onAnalyzeTranscript: (transcript: string, youtubeUrl?: string, title?: string) => Promise<void>;
  onOpenTrimmer: (clip: ViralClip) => void;
  isAnalyzing: boolean;
  analysisError?: string;
  videoCoreMessage?: string;
  rawTranscriptJson?: string;
}

const WAVE_HEIGHTS = [38, 72, 54, 92, 65, 84, 46, 95, 74, 60, 88, 52, 79, 64, 90, 44];

export const YouTubeInputPanel: React.FC<YouTubeInputPanelProps> = ({
  currentVideo,
  clips,
  selectedClip,
  onSelectClip,
  onSelectHookTitle,
  onAnalyzeUrl,
  onAnalyzeTranscript,
  onOpenTrimmer,
  isAnalyzing,
  analysisError,
  videoCoreMessage,
  rawTranscriptJson,
}) => {
  const [inputMode, setInputMode] = useState<'url' | 'transcript'>('url');
  const [inputUrl, setInputUrl] = useState('');
  const [inputTitle, setInputTitle] = useState('');
  const [transcriptText, setTranscriptText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [copiedJson, setCopiedJson] = useState(false);
  const [showJsonPreview, setShowJsonPreview] = useState(false);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const urlInputRef = useRef<HTMLInputElement>(null);

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUrl.trim()) return;
    setSelectedCategory('Semua');
    onAnalyzeUrl(inputUrl.trim(), inputTitle.trim() || undefined);
  };

  const handleAnalyzeTranscriptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transcriptText.trim()) return;
    setSelectedCategory('Semua');
    onAnalyzeTranscript(
      transcriptText.trim(),
      inputUrl.trim() || undefined,
      inputTitle.trim() || undefined
    );
  };

  const handleCopyJson = () => {
    if (!rawTranscriptJson) return;
    navigator.clipboard.writeText(rawTranscriptJson);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const availableCategories = useMemo(() => {
    const cats = Array.from(new Set(clips.map((c) => c.category)));
    return ['Semua', ...cats];
  }, [clips]);

  const filteredClips = useMemo(() => {
    if (selectedCategory === 'Semua') return clips;
    return clips.filter((c) => c.category === selectedCategory);
  }, [clips, selectedCategory]);

  const getSourceLabel = (video: YouTubeVideo) => {
    if (video.analysisSource === 'youtube_subtitle') {
      return `Auto-Subtitle YouTube (${video.subtitleLanguage || 'auto'})`;
    }
    if (video.analysisSource === 'manual_transcript') {
      return 'Transkrip Manual';
    }
    return 'Metadata Topik Video';
  };

  return (
    <section className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
      {/* Panel Header */}
      <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-100 tracking-tight">
            01. Riset &amp; Deteksi Klip AI
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Ekstraksi subtitle YouTube otomatis atau analisis transkrip panjang
          </p>
        </div>
        <span className="font-mono tabular-nums text-xs text-zinc-400 whitespace-nowrap shrink-0">
          {clips.length} Klip
        </span>
      </div>

      {/* 1A. Sumber Analisis */}
      <div className="p-5 border-b border-zinc-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-300">
            1A. Sumber Analisis Konten
          </span>
          <div className="flex items-center gap-1 p-1 bg-zinc-950 border border-zinc-800 rounded-lg">
            <button
              type="button"
              onClick={() => setInputMode('url')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                inputMode === 'url'
                  ? 'bg-zinc-800 text-zinc-50'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Youtube className="w-3.5 h-3.5 text-rose-500" />
              <span>Link YouTube</span>
            </button>
            <button
              type="button"
              onClick={() => setInputMode('transcript')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                inputMode === 'transcript'
                  ? 'bg-zinc-800 text-zinc-50'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>Transkrip Manual</span>
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {inputMode === 'url' ? (
            <motion.form
              key="url-form"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleAnalyze}
              className="space-y-2.5"
            >
              <div className="flex gap-2">
                <input
                  ref={urlInputRef}
                  type="text"
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  aria-label="Tautan Video YouTube"
                  className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={isAnalyzing || !inputUrl.trim()}
                  className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-colors duration-150 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Menganalisis</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Analisis AI</span>
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                value={inputTitle}
                onChange={(e) => setInputTitle(e.target.value)}
                placeholder="Judul / catatan topik tambahan (opsional)"
                aria-label="Judul video opsional"
                className="w-full bg-zinc-950 border border-zinc-800/80 rounded-lg px-3.5 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-zinc-600 transition-colors"
              />
              <p className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                <Subtitles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  Otomatis mengambil judul, durasi, dan subtitle YouTube publik sebelum diproses Gemini.
                </span>
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="transcript-form"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleAnalyzeTranscriptSubmit}
              className="space-y-2.5"
            >
              <textarea
                rows={4}
                value={transcriptText}
                onChange={(e) => setTranscriptText(e.target.value)}
                placeholder="Tempel transkrip ber-timestamp, misal: [00:01:15] kalimat pembuka..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition-colors resize-none leading-relaxed"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder="Link YouTube (opsional)"
                  className="w-full bg-zinc-950 border border-zinc-800/80 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-zinc-600"
                />
                <input
                  type="text"
                  value={inputTitle}
                  onChange={(e) => setInputTitle(e.target.value)}
                  placeholder="Judul video (opsional)"
                  className="w-full bg-zinc-950 border border-zinc-800/80 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-zinc-600"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-500 font-mono tabular-nums">
                  {transcriptText.trim().length} karakter (min. 40)
                </span>
                <button
                  type="submit"
                  disabled={isAnalyzing || transcriptText.trim().length < 40}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-colors duration-150 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Menganalisis</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Analisis Transkrip</span>
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {analysisError && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800/60 text-xs text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{analysisError}</span>
          </div>
        )}

        {/* Active Video Meta Row (Clean horizontal strip, no nested box clutter) */}
        {currentVideo && (
          <div className="pt-3 border-t border-zinc-800/80 flex items-center gap-3">
            <img
              src={currentVideo.thumbnailUrl}
              alt={currentVideo.title}
              referrerPolicy="no-referrer"
              className="w-16 h-10 object-cover rounded-md shrink-0 border border-zinc-800"
            />
            <div className="min-w-0 flex-1">
              <h3 className="text-xs font-semibold text-zinc-100 truncate">
                {currentVideo.title}
              </h3>
              <div className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5 truncate">
                <span className="truncate">{currentVideo.channelName}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    currentVideo.analysisSource === 'youtube_subtitle'
                      ? 'text-emerald-400 font-medium'
                      : 'text-amber-300 font-medium'
                  }
                >
                  {getSourceLabel(currentVideo)}
                </span>
              </div>
            </div>
          </div>
        )}

        {videoCoreMessage && (
          <div className="pt-3 border-t border-zinc-800/80 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-300">Pesan Inti Video</span>
              {rawTranscriptJson && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="text-[11px] font-medium text-zinc-300 hover:text-white flex items-center gap-1"
                  >
                    {copiedJson ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedJson ? 'Tersalin' : 'Salin JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowJsonPreview(!showJsonPreview)}
                    className="text-[11px] font-medium text-zinc-400 hover:text-zinc-200 underline"
                  >
                    {showJsonPreview ? 'Tutup JSON' : 'Lihat JSON'}
                  </button>
                </div>
              )}
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{videoCoreMessage}</p>
            {showJsonPreview && rawTranscriptJson && (
              <pre className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] font-mono text-zinc-300 overflow-x-auto max-h-40 whitespace-pre-wrap">
                {rawTranscriptJson}
              </pre>
            )}
          </div>
        )}
      </div>

      {/* 1B. Filter Kategori & Daftar Segmen */}
      <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-4">
        {clips.length > 0 && !isAnalyzing && (
          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">
              1B. Filter Kategori Segmen
            </span>
            <div className="flex flex-wrap gap-1.5 p-1 bg-zinc-950 border border-zinc-800 rounded-lg">
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-zinc-800 text-zinc-50'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}

        {isAnalyzing ? (
          <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-3">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-rose-500/20 to-transparent animate-scan-sweep" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">
                Memindai transkrip dan kurva retensi 3 detik pertama...
              </span>
              <span className="text-[11px] font-mono text-amber-400">AI SCAN</span>
            </div>
            {[0, 1, 2].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className="p-3.5 rounded-lg border border-zinc-800/80 bg-zinc-900/60 space-y-2 animate-pulse"
              >
                <div className="h-3 w-1/3 rounded bg-zinc-800" />
                <div className="h-4 w-4/5 rounded bg-zinc-800" />
                <div className="h-3 w-full rounded bg-zinc-800/70" />
              </div>
            ))}
          </div>
        ) : clips.length === 0 ? (
          <div className="relative overflow-hidden rounded-xl border border-zinc-800 min-h-[260px] flex flex-col justify-end p-6 bg-zinc-950">
            {!backdropFailed && (
              <img
                src={studioBackdrop.src}
                alt="Meja studio penyuntingan video gelap dengan pencahayaan hangat"
                referrerPolicy="no-referrer"
                onError={() => setBackdropFailed(true)}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div
              className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-zinc-950/45"
              aria-hidden="true"
            />
            <div className="relative z-10 space-y-3">
              <div className="flex items-center gap-3">
                <ViralClipLogo size="sm" animateIdle />
                <h3 className="font-display text-sm font-semibold text-zinc-100">
                  Siap Memotong Video Pertama Anda
                </h3>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed max-w-sm">
                Tempel tautan YouTube di kolom 1A untuk mengambil subtitle otomatis, atau gunakan tab Transkrip Manual untuk naskah panjang.
              </p>
              <button
                type="button"
                onClick={() => {
                  setInputMode('url');
                  urlInputRef.current?.focus();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors"
              >
                <span>Tempel Tautan YouTube</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-xl bg-zinc-950/40 overflow-hidden">
            {filteredClips.map((clip, idx) => {
              const isSelected = selectedClip?.id === clip.id;
              return (
                <motion.div
                  key={clip.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: idx * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={() => onSelectClip(clip)}
                  className={`p-4 cursor-pointer transition-colors duration-150 ${
                    isSelected
                      ? 'bg-zinc-900/95'
                      : 'hover:bg-zinc-900/50'
                  }`}
                >
                  {/* Clean Title-First + Unboxed Metadata */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400 font-mono tabular-nums mb-1">
                        <span className={clip.viralScore >= 92 ? 'text-rose-400 font-semibold' : 'text-amber-300 font-semibold'}>
                          Skor {clip.viralScore}/100
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans text-zinc-300">{clip.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-zinc-500" />
                          {formatSeconds(clip.startTime)}–{formatSeconds(clip.endTime)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{clip.duration}d</span>
                      </div>

                      <h4 className="font-display text-sm font-semibold text-zinc-100 leading-snug">
                        {idx + 1}. {clip.title}
                      </h4>
                    </div>

                    {isSelected && (
                      <span className="text-[11px] font-semibold text-rose-400 whitespace-nowrap shrink-0">
                        Aktif
                      </span>
                    )}
                  </div>

                  {/* Kinetic Audio / Retention Rhythm Bar when selected */}
                  {isSelected && (
                    <div className="mt-2.5 flex items-end gap-1 h-5" aria-hidden="true">
                      {WAVE_HEIGHTS.map((h, bIdx) => (
                        <span
                          key={bIdx}
                          className="flex-1 rounded-xs bg-gradient-to-t from-rose-600 to-amber-400 animate-wave-bar"
                          style={{
                            height: `${h}%`,
                            animationDelay: `${bIdx * 0.08}s`,
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Hook Subtitle Quote */}
                  <p className="mt-2.5 text-xs text-amber-200/90 bg-zinc-900/90 border border-zinc-800/80 rounded-lg px-3 py-2 leading-relaxed">
                    {clip.hookSubtitle}
                  </p>

                  {/* Selectable Visual Hook Titles */}
                  {clip.visualHookTitles && clip.visualHookTitles.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <span className="block text-[11px] font-medium text-zinc-400">
                        Pilih Hook Title pada Layar Preview:
                      </span>
                      <div className="flex flex-col gap-1">
                        {clip.visualHookTitles.map((ht, hIdx) => {
                          const active = clip.activeHookTitle === ht;
                          return (
                            <button
                              key={hIdx}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectHookTitle(clip.id, ht);
                              }}
                              className={`text-left text-xs px-3 py-1.5 rounded-lg border transition-colors duration-150 ${
                                active
                                  ? 'bg-rose-600/15 border-rose-500/70 text-zinc-50 font-medium'
                                  : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                              }`}
                            >
                              {hIdx + 1}. {ht}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Subtitle Power Words (unboxed clean inline text) */}
                  {clip.subtitlePowerWords && clip.subtitlePowerWords.length > 0 && (
                    <p className="mt-2.5 text-[11px] text-zinc-400">
                      <span className="text-zinc-500">Power Words: </span>
                      <span className="font-mono text-amber-300 font-medium">
                        {clip.subtitlePowerWords.join(' · ')}
                      </span>
                    </p>
                  )}

                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                    {clip.reasonViral}
                  </p>

                  {/* Card Actions */}
                  <div className="mt-3 pt-2.5 border-t border-zinc-800/70 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenTrimmer(clip);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-amber-300 font-medium transition-colors"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      <span>Potong Durasi</span>
                    </button>

                    {!isSelected && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400">
                        <span>Buka di Studio</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
