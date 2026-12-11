import React from 'react';
import type { WeaponId } from '../../core/types';

export const NeonSurvivorLogo: React.FC = () => (
  <svg viewBox="0 0 320 74" width="100%" style={{ maxWidth: 300, height: 'auto' }} aria-label="Neon Survivor">
    <defs>
      <linearGradient id="nsCyan" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#00F0FF" />
        <stop offset="55%" stopColor="#2CF2D6" />
        <stop offset="100%" stopColor="#FF2BD6" />
      </linearGradient>
    </defs>
    <polygon
      points="14,6 306,6 314,16 314,58 302,68 18,68 6,58 6,16"
      fill="rgba(10,15,28,0.85)"
      stroke="url(#nsCyan)"
      strokeWidth="2"
    />
    <polygon points="22,22 36,14 50,22 50,42 36,52 22,42" fill="none" stroke="#00F0FF" strokeWidth="2.2" />
    <polygon points="36,20 43,32 36,44 29,32" fill="#00F0FF" />
    <text
      x="66"
      y="35"
      fill="#F3F7FF"
      fontSize="24"
      fontWeight="800"
      letterSpacing="3.5"
      fontFamily="system-ui, sans-serif"
    >
      NEON
    </text>
    <text
      x="66"
      y="57"
      fill="#00F0FF"
      fontSize="21"
      fontWeight="800"
      letterSpacing="4.5"
      fontFamily="system-ui, sans-serif"
    >
      SURVIVOR
    </text>
  </svg>
);

export const PauseIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="4" height="16" fill="#00F0FF" />
    <rect x="14" y="4" width="4" height="16" fill="#00F0FF" />
  </svg>
);

export const WeaponIcon: React.FC<{ weapon: WeaponId; size?: number }> = ({
  weapon,
  size = 18
}) => {
  if (weapon === 'pulseBolt') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,2 17,12 12,22 7,12" fill="#00F0FF" />
      </svg>
    );
  }
  if (weapon === 'arcOrbit') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" stroke="#8B5CF6" strokeWidth="2" />
        <polygon points="12,1 15,6 9,6" fill="#00F0FF" />
        <polygon points="12,23 15,18 9,18" fill="#00F0FF" />
      </svg>
    );
  }
  if (weapon === 'skyLance') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,2 18,16 12,13 6,16" fill="#00F0FF" />
        <line x1="12" y1="13" x2="12" y2="22" stroke="#FF2BD6" strokeWidth="2.4" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="#FF2BD6" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="#00F0FF" />
    </svg>
  );
};

export const UpgradeIcon: React.FC<{ iconKey: string }> = ({ iconKey }) => {
  if (iconKey.startsWith('pulse')) {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <polygon points="14,2 21,14 14,26 7,14" fill="#00F0FF" />
        <polygon points="14,7 17,14 14,21 11,14" fill="#0E131F" />
      </svg>
    );
  }
  if (iconKey.startsWith('orbit')) {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="9" stroke="#8B5CF6" strokeWidth="2.5" />
        <polygon points="14,1 17,7 11,7" fill="#00F0FF" />
        <polygon points="14,27 17,21 11,21" fill="#00F0FF" />
      </svg>
    );
  }
  if (iconKey.startsWith('nova')) {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="10.5" stroke="#FF2BD6" strokeWidth="2.5" />
        <circle cx="14" cy="14" r="5" fill="#00F0FF" />
      </svg>
    );
  }
  if (iconKey === 'plating' || iconKey === 'shield' || iconKey === 'aegis') {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <polygon
          points="14,3 23,7 21,17 14,25 7,17 5,7"
          stroke={iconKey === 'shield' ? '#FF2BD6' : '#00F0FF'}
          strokeWidth="2.5"
          fill="rgba(0,240,255,0.16)"
        />
        <path d="M14 9V19M9 14H19" stroke="#F3F7FF" strokeWidth="2.4" />
      </svg>
    );
  }
  if (iconKey === 'regen') {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="9.5" stroke="#34F59A" strokeWidth="2.3" />
        <path d="M14 8V20M8 14H20" stroke="#34F59A" strokeWidth="2.8" />
      </svg>
    );
  }
  if (iconKey === 'flux') {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <polygon points="15,2 7,15 14,15 12,26 21,12 14,12" fill="#FF2BD6" />
      </svg>
    );
  }
  if (iconKey === 'jump') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <polygon points="14,3 23,13 18,13 18,22 10,22 10,13 5,13" fill="#00F0FF" />
        <line x1="6" y1="25" x2="22" y2="25" stroke="#8B5CF6" strokeWidth="2.4" />
      </svg>
    );
  }
  if (iconKey === 'skylance') {
    return (
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <polygon points="14,2 22,18 14,14 6,18" fill="#00F0FF" />
        <line x1="14" y1="14" x2="14" y2="26" stroke="#FF2BD6" strokeWidth="3" />
      </svg>
    );
  }
  if (iconKey === 'servos') {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <polyline points="6,19 14,9 22,19" stroke="#00F0FF" strokeWidth="2.8" />
        <polyline points="8,24 14,16 20,24" stroke="#2CF2D6" strokeWidth="2.4" />
      </svg>
    );
  }
  if (iconKey === 'optics') {
    return (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M3 14C6.5 8.2 10.2 6 14 6C17.8 6 21.5 8.2 25 14C21.5 19.8 17.8 22 14 22C10.2 22 6.5 19.8 3 14Z"
          stroke="#00F0FF"
          strokeWidth="2.3"
          fill="rgba(0,240,255,0.12)"
        />
        <circle cx="14" cy="14" r="3.6" fill="#2CF2D6" />
        <circle cx="14" cy="14" r="1.4" fill="#070A12" />
      </svg>
    );
  }
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <polygon points="14,2 22,10 18,25 10,25 6,10" fill="#2CF2D6" />
      <polygon points="14,6 18,11 16,20 12,20 10,11" fill="#0E131F" />
    </svg>
  );
};
