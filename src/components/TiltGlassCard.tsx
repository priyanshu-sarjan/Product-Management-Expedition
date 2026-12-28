'use client';

import React, { useRef } from 'react';

interface TiltGlassCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  disableTilt?: boolean;
  onClick?: () => void;
}

/**
 * Interactive 3D perspective glass card with cursor-tracking radial spotlight glow.
 */
export function TiltGlassCard({
  children,
  className = '',
  maxTilt = 4.5,
  disableTilt = false,
  onClick,
}: TiltGlassCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);

    if (!disableTilt) {
      const px = x / rect.width - 0.5;
      const py = y / rect.height - 0.5;
      el.style.transform = `perspective(1000px) rotateX(${(-py * maxTilt).toFixed(2)}deg) rotateY(${(px * maxTilt).toFixed(2)}deg) translateZ(2px)`;
    }
  };

  const handleMouseLeave = () => {
    const el = ref.current;
    if (!el) return;
    if (!disableTilt) {
      el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
    }
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`glass-panel spotlight-card rounded-2xl will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
