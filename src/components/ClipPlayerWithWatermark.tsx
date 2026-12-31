'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Smartphone,
  Monitor,
  Square,
  Volume2,
  VolumeX,
  CheckCircle,
  Grid3X3,
} from 'lucide-react';
import { ViralClip, WatermarkConfig, AspectRatio } from '../types/clipper';
import { ViralClipLogo } from './ViralClipLogo';

interface ClipPlayerWithWatermarkProps {
  clip: ViralClip | null;
  youtubeId: string;
  watermark: WatermarkConfig;
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  showSubtitleOverlay: boolean;
  onToggleSubtitle: () => void;
}

export const ClipPlayerWithWatermark: React.FC<ClipPlayerWithWatermarkProps> = ({
  clip,
  youtubeId,
  watermark,
  aspectRatio,
  onAspectRatioChange,
  showSubtitleOverlay,
  onToggleSubtitle,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);

  if (!clip || !youtubeId) {
    return (
      <section className="flex flex-col items-center justify-center h-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center studio-grid-bg">
        <ViralClipLogo size="lg" animateIdle className="mb-4" />
        <h3 className="font-display text-base font-semibold text-zinc-100">
          2A. Kanvas Pratinjau Video
        </h3>
        <p className="text-xs text-zinc-400 mt-1.5 max-w-xs leading-relaxed">
          Analisis tautan YouTube atau transkrip di panel Riset untuk mempratinjau rasio layar 9:16, zona aman platform, hook title, dan watermark.
        </p>
      </section>
    );
  }

  const getWatermarkPositionClass = () => {
    switch (watermark.position) {
      case 'top-left':
        return 'top-4 left-4';
      case 'top-center':
        return 'top-4 left-1/2 -translate-x-1/2';
      case 'top-right':
        return 'top-4 right-4';
      case 'center-left':
        return 'top-1/2 -translate-y-1/2 left-4';
      case 'center':
        return 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2';
      case 'center-right':
        return 'top-1/2 -translate-y-1/2 right-4';
      case 'bottom-left':
        return 'bottom-14 left-4';
      case 'bottom-center':
        return 'bottom-14 left-1/2 -translate-x-1/2';
      case 'bottom-right':
        return 'bottom-14 right-4';
      default:
        return 'top-4 right-4';
    }
  };

  const getWatermarkStyleClass = () => {
    switch (watermark.style) {
      case 'glass':
        return 'px-3 py-1.5 rounded-lg bg-zinc-950/80 backdrop-blur-md border border-white/20 flex items-center gap-1.5';
      case 'neon':
        return 'px-3 py-1.5 rounded-lg bg-zinc-950/90 border border-amber-400 flex items-center gap-1.5 font-bold';
      case 'verified':
        return 'px-3 py-1 rounded-lg bg-black/85 border border-zinc-700 flex items-center gap-1.5 font-semibold';
      case 'minimal':
      default:
        return 'px-2 py-1 font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] flex items-center gap-1.5';
    }
  };

  const getAspectRatioClasses = () => {
    if (aspectRatio === '9:16') {
      return 'w-[250px] sm:w-[270px] aspect-[9/16]';
    }
    if (aspectRatio === '1:1') {
      return 'w-[300px] sm:w-[340px] aspect-square';
    }
    return 'w-full max-w-[480px] aspect-video';
  };

  const embedUrl = `https://www.youtube.com/embed/${youtubeId}?start=${clip.startTime}&end=${clip.endTime}&autoplay=1&mute=${
    isMuted ? 1 : 0
  }&loop=1&playlist=${youtubeId}&controls=0&modestbranding=1&rel=0`;

  return (
    <section className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
      {/* Studio Controls Header */}
      <div className="px-4 py-3 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
          <button
            type="button"
            onClick={() => onAspectRatioChange('9:16')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
              aspectRatio === '9:16'
                ? 'bg-zinc-800 text-zinc-50'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>9:16</span>
          </button>
          <button
            type="button"
            onClick={() => onAspectRatioChange('16:9')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
              aspectRatio === '16:9'
                ? 'bg-zinc-800 text-zinc-50'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>16:9</span>
          </button>
          <button
            type="button"
            onClick={() => onAspectRatioChange('1:1')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
              aspectRatio === '1:1'
                ? 'bg-zinc-800 text-zinc-50'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            <span>1:1</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSafeZone(!showSafeZone)}
            title="Tampilkan batas aman UI TikTok / Reels"
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              showSafeZone
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>Zona Aman</span>
          </button>
          <button
            type="button"
            onClick={onToggleSubtitle}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 ${
              showSubtitleOverlay
                ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Subtitle
          </button>
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="p-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-colors"
            title={isMuted ? 'Nyalakan audio' : 'Matikan audio'}
            aria-label={isMuted ? 'Nyalakan audio' : 'Matikan audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-zinc-200" />}
          </button>
        </div>
      </div>

      {/* Video Viewport Stage */}
      <div className="flex-1 bg-zinc-950 studio-grid-bg flex items-center justify-center p-4 relative overflow-hidden">
        <motion.div
          layout
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className={`relative bg-black rounded-xl overflow-hidden border border-zinc-700/80 shadow-2xl ${getAspectRatioClasses()}`}
        >
          <iframe
            src={embedUrl}
            title={clip.title}
            className="w-full h-full object-cover pointer-events-auto"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />

          {/* Broadcast Safe Zone Guide Overlay */}
          {showSafeZone && aspectRatio === '9:16' && (
            <div className="absolute inset-0 z-10 pointer-events-none">
              <div className="absolute inset-x-3 top-10 bottom-24 border border-dashed border-amber-400/50 rounded-lg" />
              <div className="absolute right-2 bottom-20 w-10 h-32 border border-dashed border-rose-400/60 rounded bg-rose-500/10 flex items-center justify-center">
                <span className="text-[8px] font-mono text-rose-300 -rotate-90 whitespace-nowrap">
                  UI IKON
                </span>
              </div>
              <div className="absolute inset-x-3 bottom-3 h-14 border border-dashed border-rose-400/60 rounded bg-rose-500/10 flex items-center justify-center">
                <span className="text-[9px] font-mono text-rose-300">
                  ZONA CAPTION SOSMED
                </span>
              </div>
            </div>
          )}

          {/* Live Watermark Overlay */}
          {watermark.text && (
            <motion.div
              key={watermark.position}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{
                opacity: watermark.opacity / 100,
                scale: watermark.scale / 100,
              }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`absolute z-20 pointer-events-none ${getWatermarkPositionClass()}`}
            >
              <div
                className={getWatermarkStyleClass()}
                style={{ color: watermark.textColor }}
              >
                <span className="text-xs font-bold whitespace-nowrap">
                  {watermark.text}
                </span>
                {watermark.style === 'verified' && (
                  <CheckCircle className="w-3.5 h-3.5 text-amber-400" />
                )}
              </div>
            </motion.div>
          )}

          {/* Visual Hook Title Overlay */}
          {clip.activeHookTitle && (
            <motion.div
              key={clip.activeHookTitle}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute top-12 left-4 right-4 z-20 pointer-events-none text-center"
            >
              <div className="inline-block px-3 py-1.5 rounded-lg bg-rose-600/95 border border-white/25 shadow-lg">
                <p className="font-display text-xs font-bold text-white uppercase tracking-tight leading-tight">
                  {clip.activeHookTitle}
                </p>
              </div>
            </motion.div>
          )}

          {/* Dynamic Subtitle Karaoke Overlay */}
          {showSubtitleOverlay && (
            <div className="absolute bottom-5 left-4 right-4 z-20 pointer-events-none text-center">
              <div className="inline-block px-3 py-1.5 rounded-lg bg-zinc-950/85 border border-amber-400/35 backdrop-blur-sm">
                <p className="text-xs font-extrabold text-white uppercase tracking-wide leading-snug">
                  {(() => {
                    const words = clip.hookSubtitle.split(/(\s+)/);
                    const powerSet = new Set(
                      (clip.subtitlePowerWords || []).map((pw) =>
                        pw.toLowerCase().replace(/[^a-z0-9]/gi, '')
                      )
                    );
                    if (powerSet.size === 0) {
                      return <span className="text-amber-300">{clip.hookSubtitle}</span>;
                    }
                    return words.map((token, idx) => {
                      const clean = token.toLowerCase().replace(/[^a-z0-9]/gi, '');
                      if (clean && powerSet.has(clean)) {
                        return (
                          <span
                            key={idx}
                            className="inline-block text-amber-300 underline decoration-amber-400 decoration-2 mx-0.5"
                          >
                            {token}
                          </span>
                        );
                      }
                      return <span key={idx}>{token}</span>;
                    });
                  })()}
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Unboxed Footer Metadata */}
      <div className="px-4 py-3 border-t border-zinc-800 flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-zinc-200 truncate">{clip.title}</span>
        <span className="font-mono tabular-nums text-zinc-400 whitespace-nowrap shrink-0">
          Skor {clip.viralScore}/100 · {clip.duration}d · {aspectRatio}
        </span>
      </div>
    </section>
  );
};
