'use client';

import React from 'react';
import { motion } from 'motion/react';
import { ViralClipLogo } from './ViralClipLogo';
import { SocialAccount } from '../types/clipper';

export type WorkspaceCategory = 'all' | 'research' | 'studio' | 'publish';

interface HeaderProps {
  connectedAccounts: SocialAccount[];
  workspaceCategory: WorkspaceCategory;
  onSelectCategory: (category: WorkspaceCategory) => void;
  onOpenSocialModal: () => void;
  onOpenGuideModal: () => void;
  onOpenHistoryModal: () => void;
  publishedCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  connectedAccounts,
  workspaceCategory,
  onSelectCategory,
  onOpenSocialModal,
  onOpenGuideModal,
  onOpenHistoryModal,
  publishedCount,
}) => {
  const connectedCount = connectedAccounts.filter((a) => a.connected).length;

  const navLinks: {
    id: string;
    label: string;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'all',
      label: 'Semua Studio',
      active: workspaceCategory === 'all',
      onClick: () => onSelectCategory('all'),
    },
    {
      id: 'research',
      label: 'Riset Klip',
      active: workspaceCategory === 'research',
      onClick: () => onSelectCategory('research'),
    },
    {
      id: 'studio',
      label: 'Studio Visual',
      active: workspaceCategory === 'studio',
      onClick: () => onSelectCategory('studio'),
    },
    {
      id: 'publish',
      label: 'Distribusi',
      active: workspaceCategory === 'publish',
      onClick: () => onSelectCategory('publish'),
    },
    {
      id: 'history',
      label: publishedCount > 0 ? `Riwayat (${publishedCount})` : 'Riwayat',
      active: false,
      onClick: onOpenHistoryModal,
    },
  ];

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand lockup (single-line wordmark + animated logo) */}
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className="flex items-center gap-3 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-lg"
        >
          <ViralClipLogo size="md" />
          <span className="font-display text-lg font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 group-hover:text-white transition-colors">
            Klipraksa
          </span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navigasi Studio"
          className="hidden lg:flex items-center gap-6 text-sm font-medium"
        >
          {navLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded ${
                item.active ? 'text-zinc-50 font-semibold' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <span>{item.label}</span>
              {item.active && (
                <motion.span
                  layoutId="header-active-underline"
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-gradient-to-r from-rose-500 to-amber-400"
                />
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenGuideModal}
            className="py-2 text-zinc-400 hover:text-amber-300 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
          >
            Panduan FYP
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSocialModal}
            className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            Kelola Akun ({connectedCount})
          </button>
        </div>
      </div>
    </header>
  );
};
