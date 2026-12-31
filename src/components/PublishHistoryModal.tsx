'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Flame, ExternalLink, CheckCircle, Clock } from 'lucide-react';
import { PublishRecord } from '../types/clipper';

interface PublishHistoryModalProps {
  records: PublishRecord[];
  onClose: () => void;
}

export const PublishHistoryModal: React.FC<PublishHistoryModalProps> = ({
  records,
  onClose,
}) => {
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
      >
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            <h3 className="font-display text-sm font-semibold text-zinc-100">
              Riwayat Simulasi Unggahan
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            aria-label="Tutup modal riwayat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-3 flex-1">
          {records.length === 0 ? (
            <div className="text-center py-12 text-zinc-400">
              <Flame className="w-10 h-10 mx-auto mb-3 text-zinc-600" />
              <p className="text-sm font-semibold text-zinc-200">Belum Ada Riwayat Unggahan</p>
              <p className="text-xs mt-1 max-w-sm mx-auto leading-relaxed">
                Setiap simulasi unggah atau penjadwalan cuplikan video akan tercatat di daftar ini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800 border border-zinc-800 rounded-xl bg-zinc-950 overflow-hidden">
              {records.map((rec) => {
                const thumbBroken = brokenThumbs[rec.id] || !rec.videoThumbnail;
                return (
                  <div key={rec.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {thumbBroken ? (
                          <div className="w-16 h-11 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-mono text-zinc-400 shrink-0">
                            CLIP
                          </div>
                        ) : (
                          <img
                            src={rec.videoThumbnail}
                            alt={rec.clipTitle}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenThumbs((prev) => ({ ...prev, [rec.id]: true }))
                            }
                            className="w-16 h-11 rounded-md object-cover border border-zinc-800 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-zinc-100 line-clamp-1">
                            {rec.clipTitle}
                          </h4>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            Watermark: <span className="font-mono text-amber-300">{rec.watermarkText}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{rec.publishedAt}</span>
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                          rec.status === 'published' ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {rec.status === 'published' ? (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Tersimpan</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Terjadwal ({rec.scheduledTime})</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                      <span className="font-mono">
                        Target: {rec.platforms.join(' · ')}
                      </span>
                      <span className="text-rose-400 font-medium">{rec.predictedViews}</span>
                    </div>

                    {rec.shareLinks && rec.shareLinks.length > 0 && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {rec.shareLinks.map((link) => (
                          <a
                            key={link.platform}
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-zinc-400 hover:text-zinc-100 underline inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Tautan {link.platform}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium text-xs rounded-lg transition-colors"
          >
            Tutup
          </button>
        </div>
      </motion.div>
    </div>
  );
};
