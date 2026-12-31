'use client';

import React from 'react';
import { motion } from 'motion/react';

interface ViralClipLogoProps {
  size?: 'sm' | 'md' | 'lg';
  animateIdle?: boolean;
  className?: string;
}

export const ViralClipLogo: React.FC<ViralClipLogoProps> = ({
  size = 'md',
  animateIdle = false,
  className = '',
}) => {
  const dimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-9 h-9';

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dimensions} ${className}`}
      whileHover="hover"
      initial="rest"
      animate={animateIdle ? 'idle' : 'rest'}
    >
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vc-blade-top" x1="6" y1="6" x2="36" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="55%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#BE123C" />
          </linearGradient>
          <linearGradient id="vc-blade-bottom" x1="12" y1="22" x2="38" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <clipPath id="vc-frame-clip">
            <rect x="4" y="4" width="36" height="36" rx="9" />
          </clipPath>
        </defs>

        {/* Outer studio frame */}
        <rect
          x="4"
          y="4"
          width="36"
          height="36"
          rx="9"
          fill="#111115"
          stroke="#27272A"
          strokeWidth="1.5"
        />

        {/* Subtle kinetic film sprocket ticks inside left/right edge */}
        <g clipPath="url(#vc-frame-clip)" opacity="0.55">
          <g className={animateIdle ? 'animate-sprocket-march' : ''}>
            <rect x="6.5" y="7" width="2" height="3.5" rx="0.7" fill="#52525B" />
            <rect x="6.5" y="13.5" width="2" height="3.5" rx="0.7" fill="#52525B" />
            <rect x="6.5" y="20" width="2" height="3.5" rx="0.7" fill="#52525B" />
            <rect x="6.5" y="26.5" width="2" height="3.5" rx="0.7" fill="#52525B" />
            <rect x="6.5" y="33" width="2" height="3.5" rx="0.7" fill="#52525B" />
            <rect x="6.5" y="39.5" width="2" height="3.5" rx="0.7" fill="#52525B" />
          </g>
        </g>

        {/* Upper-left sheared cinema blade */}
        <motion.path
          d="M12 12.5C12 11.12 13.12 10 14.5 10H31.5C32.6 10 33.24 11.24 32.6 12.14L23.1 25.3C22.65 25.92 21.85 26.18 21.12 25.95L12.7 23.3C12.28 23.16 12 22.77 12 22.33V12.5Z"
          fill="url(#vc-blade-top)"
          variants={{
            rest: { x: 0, y: 0 },
            idle: { x: [0, -0.6, 0], y: [0, -0.6, 0], transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } },
            hover: { x: -1.4, y: -1.2, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } },
          }}
        />

        {/* Lower-right tungsten cut prism */}
        <motion.path
          d="M14.2 28.4L31.2 18.8C32.25 18.2 33.5 18.96 33.5 20.16V31.5C33.5 32.88 32.38 34 31 34H15.6C14.1 34 13.3 32.24 14.2 31.04V28.4Z"
          fill="url(#vc-blade-bottom)"
          variants={{
            rest: { x: 0, y: 0 },
            idle: { x: [0, 0.6, 0], y: [0, 0.6, 0], transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } },
            hover: { x: 1.4, y: 1.2, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } },
          }}
        />

        {/* Central precision play-aperture core */}
        <motion.path
          d="M19.5 17.2L27.2 22L19.5 26.8V17.2Z"
          fill="#FAFAFA"
          variants={{
            rest: { scale: 1 },
            idle: { scale: [1, 1.06, 1], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } },
            hover: { scale: 1.12, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } },
          }}
          style={{ originX: '22px', originY: '22px' }}
        />

        {/* Diagonal metallic gleam across frame */}
        <g clipPath="url(#vc-frame-clip)" pointerEvents="none">
          <rect
            x="0"
            y="0"
            width="10"
            height="48"
            fill="white"
            opacity="0.16"
            className="animate-logo-sheen"
          />
        </g>
      </svg>
    </motion.div>
  );
};
