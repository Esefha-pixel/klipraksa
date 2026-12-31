'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, CheckCircle2, ShieldCheck, Share2, PlusCircle } from 'lucide-react';
import { SocialAccount, SocialPlatform } from '../types/clipper';

interface SocialConnectModalProps {
  accounts: SocialAccount[];
  onToggleAccount: (id: SocialPlatform) => void;
  onClose: () => void;
}

export const SocialConnectModal: React.FC<SocialConnectModalProps> = ({
  accounts,
  onToggleAccount,
  onClose,
}) => {
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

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
            <Share2 className="w-4 h-4 text-amber-400" />
            <h3 className="font-display text-sm font-semibold text-zinc-100">
              Integrasi Akun Media Sosial
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            aria-label="Tutup modal akun sosial"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto studio-scroll">
          <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-300 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <p className="font-semibold text-zinc-100">Mode Pratinjau Target Distribusi</p>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                Aktifkan atau nonaktifkan kanal distribusi di bawah untuk menguji simulasi penjadwalan unggah multi-platform.
              </p>
            </div>
          </div>

          <div className="divide-y divide-zinc-800 border border-zinc-800 rounded-xl bg-zinc-950 overflow-hidden">
            {accounts.map((acc) => {
              const showFallback = failedAvatars[acc.id] || !acc.avatarUrl;
              return (
                <div
                  key={acc.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {showFallback ? (
                      <div className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-semibold text-zinc-200 shrink-0">
                        {acc.platformName.slice(0, 2).toUpperCase()}
                      </div>
                    ) : (
                      <img
                        src={acc.avatarUrl}
                        alt={acc.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedAvatars((prev) => ({ ...prev, [acc.id]: true }))
                        }
                        className="w-9 h-9 rounded-lg border border-zinc-700 object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-zinc-100 truncate">
                        {acc.name}
                      </h4>
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {acc.platformName} · {acc.username} · {acc.followers}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleAccount(acc.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      acc.connected
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700'
                    }`}
                  >
                    {acc.connected ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Terhubung
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <PlusCircle className="w-3.5 h-3.5" />
                        Hubungkan
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-4 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs rounded-lg transition-colors"
          >
            Selesai
          </button>
        </div>
      </motion.div>
    </div>
  );
};
