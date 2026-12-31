'use client';

import React from 'react';
import { Sliders, Check } from 'lucide-react';
import { WatermarkConfig, WatermarkPosition, WatermarkStyle } from '../types/clipper';

interface WatermarkEditorPanelProps {
  watermark: WatermarkConfig;
  onChangeWatermark: (updated: WatermarkConfig) => void;
}

export const WatermarkEditorPanel: React.FC<WatermarkEditorPanelProps> = ({
  watermark,
  onChangeWatermark,
}) => {
  const positions: { id: WatermarkPosition; label: string }[] = [
    { id: 'top-left', label: 'Kiri Atas' },
    { id: 'top-center', label: 'Tengah Atas' },
    { id: 'top-right', label: 'Kanan Atas' },
    { id: 'center-left', label: 'Tengah Kiri' },
    { id: 'center', label: 'Pusat' },
    { id: 'center-right', label: 'Tengah Kanan' },
    { id: 'bottom-left', label: 'Kiri Bawah' },
    { id: 'bottom-center', label: 'Tengah Bawah' },
    { id: 'bottom-right', label: 'Kanan Bawah' },
  ];

  const styles: { id: WatermarkStyle; label: string; desc: string }[] = [
    { id: 'glass', label: 'Glassmorphism', desc: 'Latar transparan kabur' },
    { id: 'neon', label: 'Garis Amber', desc: 'Bingkai kontras hangat' },
    { id: 'verified', label: 'Centang Resmi', desc: 'Tanda akun terverifikasi' },
    { id: 'minimal', label: 'Teks Bersih', desc: 'Tanpa kotak latar' },
  ];

  const textColors = [
    { hex: '#FFFFFF', label: 'Putih' },
    { hex: '#FBBF24', label: 'Amber' },
    { hex: '#FB7185', label: 'Mawar' },
  ];

  const presets = ['@kanal_resmi', '@shorts_harian', 'KLIP PILIHAN', '© KARYA ASLI'];

  return (
    <section className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-100 tracking-tight">
            2B. Studio Watermark
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Identitas teks, gaya tampilan, warna, dan tata letak layar
          </p>
        </div>
        <span className="text-xs text-zinc-400 font-mono tabular-nums whitespace-nowrap shrink-0">
          {watermark.scale}% · {watermark.opacity}%
        </span>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll p-5 space-y-5">
        {/* 2B.1 Identitas Teks & Warna */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor="watermark-text-input" className="text-xs font-medium text-zinc-200">
              2B.1 Identitas Teks &amp; Warna
            </label>
            <div className="flex items-center gap-1.5">
              {textColors.map((c) => {
                const selected = watermark.textColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => onChangeWatermark({ ...watermark, textColor: c.hex })}
                    aria-label={`Warna ${c.label}`}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                      selected
                        ? 'bg-zinc-800 border-zinc-500 text-zinc-100'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <input
            id="watermark-text-input"
            type="text"
            value={watermark.text}
            onChange={(e) => onChangeWatermark({ ...watermark, text: e.target.value })}
            placeholder="Contoh: @username_kamu"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-amber-400 font-mono"
          />

          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeWatermark({ ...watermark, text: preset })}
                className="text-[11px] px-2.5 py-1 rounded-md bg-zinc-950 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* 2B.2 Gaya Visual */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-200">
            2B.2 Gaya Visual
          </span>
          <div className="grid grid-cols-2 gap-2">
            {styles.map((s) => {
              const isSelected = watermark.style === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChangeWatermark({ ...watermark, style: s.id })}
                  className={`p-3 rounded-lg border text-left transition-colors duration-150 ${
                    isSelected
                      ? 'bg-zinc-800 border-amber-400/70 text-zinc-50'
                      : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-100">{s.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5 truncate">{s.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2B.3 Posisi Layar 3x3 */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-200">
            2B.3 Posisi Layar (Grid 3x3)
          </span>
          <div className="grid grid-cols-3 gap-1.5 p-2 bg-zinc-950 rounded-xl border border-zinc-800">
            {positions.map((pos) => {
              const isSelected = watermark.position === pos.id;
              return (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => onChangeWatermark({ ...watermark, position: pos.id })}
                  className={`py-2 px-1.5 rounded-md text-[11px] font-medium transition-colors duration-150 ${
                    isSelected
                      ? 'bg-amber-400 text-zinc-950 font-semibold'
                      : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  {pos.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2B.4 Skala & Transparansi */}
        <div className="space-y-3 pt-3 border-t border-zinc-800/80">
          <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            <span>2B.4 Skala &amp; Transparansi</span>
          </span>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Ukuran Skala</span>
              <span className="font-mono tabular-nums text-zinc-200">{watermark.scale}%</span>
            </div>
            <input
              type="range"
              min="60"
              max="150"
              value={watermark.scale}
              onChange={(e) => onChangeWatermark({ ...watermark, scale: Number(e.target.value) })}
              className="w-full accent-amber-400 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Transparansi</span>
              <span className="font-mono tabular-nums text-zinc-200">{watermark.opacity}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="100"
              value={watermark.opacity}
              onChange={(e) => onChangeWatermark({ ...watermark, opacity: Number(e.target.value) })}
              className="w-full accent-rose-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
