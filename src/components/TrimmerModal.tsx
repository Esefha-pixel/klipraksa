'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X, Scissors, Clock, CheckCircle } from 'lucide-react';
import { ViralClip } from '../types/clipper';

interface TrimmerModalProps {
  clip: ViralClip | null;
  onClose: () => void;
  onSaveTrim: (updatedClip: ViralClip) => void;
}

export const TrimmerModal: React.FC<TrimmerModalProps> = ({
  clip,
  onClose,
  onSaveTrim,
}) => {
  const [startTime, setStartTime] = useState<number>(clip?.startTime ?? 0);
  const [endTime, setEndTime] = useState<number>(clip?.endTime ?? 45);

  useEffect(() => {
    if (clip) {
      setStartTime(clip.startTime);
      setEndTime(clip.endTime);
    }
  }, [clip]);

  if (!clip) return null;

  const duration = Math.max(1, endTime - startTime);

  const handleSave = () => {
    onSaveTrim({
      ...clip,
      startTime,
      endTime,
      duration,
    });
    onClose();
  };

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-amber-400" />
            <h3 className="font-display text-sm font-semibold text-zinc-100">
              Potong &amp; Sesuaikan Durasi Cuplikan
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            aria-label="Tutup modal pemotongan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <h4 className="text-xs font-semibold text-zinc-100 line-clamp-1">{clip.title}</h4>
            <p className="text-xs text-zinc-400 mt-1">
              Geser kontrol di bawah untuk menentukan detik awal dan akhir cuplikan.
            </p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-zinc-800 border border-zinc-800 rounded-xl bg-zinc-950 py-3 text-center">
            <div>
              <span className="block text-[11px] text-zinc-500">Mulai</span>
              <span className="text-sm font-semibold font-mono tabular-nums text-zinc-100">
                {formatSec(startTime)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-zinc-500">Durasi</span>
              <span className="text-sm font-semibold font-mono tabular-nums text-amber-400">
                {duration}d
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-zinc-500">Selesai</span>
              <span className="text-sm font-semibold font-mono tabular-nums text-rose-400">
                {formatSec(endTime)}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-zinc-300 mb-1.5">
                <span>Detik Awal</span>
                <span className="font-mono tabular-nums text-zinc-100">{startTime}d</span>
              </div>
              <input
                type="range"
                min="0"
                max={Math.max(0, endTime - 5)}
                value={startTime}
                onChange={(e) => setStartTime(Number(e.target.value))}
                className="w-full accent-amber-400 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-zinc-300 mb-1.5">
                <span>Detik Akhir</span>
                <span className="font-mono tabular-nums text-rose-400">{endTime}d</span>
              </div>
              <input
                type="range"
                min={startTime + 5}
                max={startTime + 180}
                value={endTime}
                onChange={(e) => setEndTime(Number(e.target.value))}
                className="w-full accent-rose-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-300 flex items-start gap-2">
            <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Durasi paling optimal untuk retensi TikTok, IG Reels, dan Shorts adalah 30–55 detik.
            </span>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-zinc-800 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Simpan Pemotongan</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
