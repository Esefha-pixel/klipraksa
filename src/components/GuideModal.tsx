'use client';

import React from 'react';
import { motion } from 'motion/react';
import { X, HelpCircle } from 'lucide-react';

interface GuideModalProps {
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  const principles = [
    {
      title: '01. Retensi 3 Detik Pertama',
      desc: 'Mulai klip langsung dari pernyataan tajam atau konflik utama tanpa kata pembuka panjang agar penonton tidak langsung menggeser layar.',
    },
    {
      title: '02. Zona Aman Watermark & Hook',
      desc: 'Aktifkan fitur Zona Aman di panel Preview untuk memastikan watermark dan judul hook tidak tertumpuk tombol like atau teks caption di TikTok dan Reels.',
    },
    {
      title: '03. Jam Emas Unggahan Indonesia',
      desc: 'Jadwalkan publikasi pada jam istirahat siang (12:00–13:00 WIB) atau waktu santai malam (19:00–21:00 WIB).',
    },
    {
      title: '04. Kombinasi Hashtag Terarah',
      desc: 'Padukan 2–3 hashtag spesifik topik video dengan 2 hashtag jangkauan luas agar sistem rekomendasi cepat mengenali audiens.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
      >
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-amber-400" />
            <h3 className="font-display text-sm font-semibold text-zinc-100">
              Panduan Algoritma Video Pendek
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            aria-label="Tutup modal panduan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll divide-y divide-zinc-800">
          {principles.map((item) => (
            <div key={item.title} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
              <h4 className="font-display text-xs font-semibold text-amber-300">
                {item.title}
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="px-5 py-4 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-lg transition-colors"
          >
            Mengerti
          </button>
        </div>
      </motion.div>
    </div>
  );
};
