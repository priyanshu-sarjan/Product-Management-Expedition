'use client';

import React, { useEffect, useRef } from 'react';
import type { ScenarioId } from '@/lib/types';

interface Orbital3DCoreProps {
  fundedPct: number;
  activeScenario: ScenarioId | null;
  pulseTick: number;
  equityPct: number;
  debtPct: number;
  savingsPct: number;
  pointerNorm: { x: number; y: number };
  onUserInteract?: (kind: string) => void;
}

const SCENARIO_COLORS: Record<string, { primary: string; secondary: string; glow: string }> = {
  default: { primary: '#A855F7', secondary: '#00D09C', glow: 'rgba(139, 92, 246, 0.55)' },
  market_dip: { primary: '#FB7185', secondary: '#A855F7', glow: 'rgba(251, 113, 133, 0.52)' },
  market_rally: { primary: '#00D09C', secondary: '#34D399', glow: 'rgba(0, 208, 156, 0.58)' },
  inflation_shock: { primary: '#F59E0B', secondary: '#FB7185', glow: 'rgba(245, 158, 11, 0.50)' },
  rate_cut: { primary: '#38BDF8', secondary: '#A855F7', glow: 'rgba(56, 189, 248, 0.50)' },
  income_raise: { primary: '#C084FC', secondary: '#00D09C', glow: 'rgba(192, 132, 252, 0.62)' },
  job_loss: { primary: '#F97316', secondary: '#A855F7', glow: 'rgba(249, 115, 22, 0.48)' },
};

/**
 * High-FPS Interactive 3D Metallic Orbital Ribbon Sculpture inspired by the dark-violet
 * sculptural rings centerpiece in the reference UI. Supports:
 *  - Real-time cursor parallax tilt & specular light tracking
 *  - Click-and-drag 3D orbital rotation with smooth inertia
 *  - Scenario-reactive color & speed modulation
 *  - Keyboard-triggered shockwave pulse rings
 */
export function Orbital3DCore({
  fundedPct,
  activeScenario,
  pulseTick,
  equityPct,
  debtPct,
  savingsPct,
  pointerNorm,
  onUserInteract,
}: Orbital3DCoreProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    rotY: 0.4,
    rotX: 0.28,
    velY: 0.004,
    velX: 0,
  });
  const pulseRef = useRef({ age: 100 });
  const propsRef = useRef({
    fundedPct,
    activeScenario,
    equityPct,
    debtPct,
    savingsPct,
    pointerNorm,
  });

  useEffect(() => {
    propsRef.current = {
      fundedPct,
      activeScenario,
      equityPct,
      debtPct,
      savingsPct,
      pointerNorm,
    };
  }, [fundedPct, activeScenario, equityPct, debtPct, savingsPct, pointerNorm]);

  useEffect(() => {
    if (pulseTick > 0) {
      pulseRef.current.age = 0;
      dragRef.current.velY += 0.022;
    }
  }, [pulseTick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let time = 0;

    // Precompute orbital particle cloud (subtle stardust nodes representing SIP milestones)
    const particles = Array.from({ length: 68 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 68);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 148 + (i % 7) * 14;
      return { phi, theta, radius, size: 1.1 + (i % 3) * 0.65, phase: i * 0.4 };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const project = (x: number, y: number, z: number, cx: number, cy: number, fov: number) => {
      const scale = fov / (fov + z);
      return { sx: cx + x * scale, sy: cy + y * scale, scale, z };
    };

    const rotate3D = (
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number
    ) => {
      // Rotate Y
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      let nx = x * cosY + z * sinY;
      let nz = -x * sinY + z * cosY;
      // Rotate X
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const ny = y * cosX - nz * sinX;
      nz = y * sinX + nz * cosX;
      // Rotate Z
      const cosZ = Math.cos(rz);
      const sinZ = Math.sin(rz);
      const fx = nx * cosZ - ny * sinZ;
      const fy = nx * sinZ + ny * cosZ;
      return { x: fx, y: fy, z: nz };
    };

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w === 0 || h === 0) {
        raf = requestAnimationFrame(render);
        return;
      }

      const cx = w * 0.5;
      const cy = h * 0.5;
      const fov = 520;
      const baseScale = Math.min(w, h) / 420;
      const state = propsRef.current;
      const palette =
        SCENARIO_COLORS[state.activeScenario ?? 'default'] ?? SCENARIO_COLORS.default;

      time += 0.014;
      pulseRef.current.age += 0.028;

      const drag = dragRef.current;
      if (!drag.active) {
        drag.rotY += 0.0042 + drag.velY * 0.35;
        drag.rotX += drag.velX * 0.35;
        drag.velY *= 0.94;
        drag.velX *= 0.92;
      }

      const targetTiltX = drag.rotX + state.pointerNorm.y * 0.32;
      const targetTiltY = drag.rotY + state.pointerNorm.x * 0.42;

      ctx.clearRect(0, 0, w, h);

      // Deep ambient back glow sphere
      const bgGlow = ctx.createRadialGradient(
        cx + state.pointerNorm.x * 36,
        cy + state.pointerNorm.y * 28,
        16,
        cx,
        cy,
        205 * baseScale
      );
      bgGlow.addColorStop(0, palette.glow);
      bgGlow.addColorStop(0.45, 'rgba(76, 29, 149, 0.24)');
      bgGlow.addColorStop(1, 'rgba(5, 3, 11, 0)');
      ctx.fillStyle = bgGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 210 * baseScale, 0, Math.PI * 2);
      ctx.fill();

      // Expanding pulse ring on keyboard press / scenario trigger
      if (pulseRef.current.age < 1.2) {
        const p = pulseRef.current.age / 1.2;
        ctx.save();
        ctx.strokeStyle = palette.secondary;
        ctx.globalAlpha = (1 - p) * 0.72;
        ctx.lineWidth = 2.5 * (1 - p * 0.6);
        ctx.beginPath();
        ctx.arc(cx, cy, (80 + p * 145) * baseScale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw sculptural coiled metallic rings (signature look from uploaded UI image)
      const ringCount = 9;
      type Segment = {
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        z: number;
        width: number;
        color: string;
        specular: number;
      };
      const segments: Segment[] = [];

      for (let r = 0; r < ringCount; r++) {
        const spread = (r - (ringCount - 1) / 2) / ((ringCount - 1) / 2); // -1..1
        const ringRadius = (132 - Math.abs(spread) * 28) * baseScale;
        const zOffset = spread * 54 * baseScale;
        const tiltZ = spread * 0.28 + Math.sin(time * 0.55 + r * 0.45) * 0.08;
        const ringRotY = targetTiltY + r * 0.14 + Math.sin(time * 0.4 + r * 0.3) * 0.12;
        const ringRotX = targetTiltX + r * 0.1;

        const isEmeraldRing = r === 1 || r === ringCount - 2;
        const steps = 64;
        let prev: { sx: number; sy: number; scale: number; z: number } | null = null;

        for (let s = 0; s <= steps; s++) {
          const ang = (s / steps) * Math.PI * 2;
          const wave = Math.sin(ang * 3 + time * 1.1 + r * 0.5) * 6 * baseScale;
          const lx = Math.cos(ang) * (ringRadius + wave);
          const ly = Math.sin(ang) * (ringRadius * 0.72 + wave * 0.6);
          const lz = zOffset + Math.cos(ang * 2 - time * 0.7 + r) * 14 * baseScale;

          const rot = rotate3D(lx, ly, lz, ringRotX, ringRotY, tiltZ);
          const pr = project(rot.x, rot.y, rot.z, cx, cy, fov);

          if (prev) {
            // Directional specular reflection responding to mouse position
            const lightDirX = state.pointerNorm.x * 0.7 + 0.35;
            const lightDirY = state.pointerNorm.y * 0.7 - 0.55;
            const nx = Math.cos(ang);
            const ny = Math.sin(ang);
            const dot = Math.max(0, nx * lightDirX + ny * lightDirY);
            const spec = Math.pow(dot, 2.2);

            const color = isEmeraldRing
              ? spec > 0.36
                ? palette.secondary
                : `rgba(12, 34, 30, 0.92)`
              : spec > 0.44
                ? '#EDE9FE'
                : spec > 0.24
                  ? palette.primary
                  : `rgba(22, 13, 38, 0.95)`;

            segments.push({
              x1: prev.sx,
              y1: prev.sy,
              x2: pr.sx,
              y2: pr.sy,
              z: (prev.z + pr.z) / 2,
              width: Math.max(1.8, (8.2 - Math.abs(spread) * 2.4) * pr.scale * baseScale),
              color,
              specular: spec,
            });
          }
          prev = pr;
        }
      }

      // Depth-sort ring segments back to front for crisp glossy obsidian overlap
      segments.sort((a, b) => b.z - a.z);

      ctx.lineCap = 'round';
      for (const seg of segments) {
        // Dark metallic core body
        ctx.strokeStyle = 'rgba(11, 7, 22, 0.94)';
        ctx.lineWidth = seg.width + 2.4;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Chromatic specular edge ribbon
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = seg.specular > 0.35 ? seg.width * 0.56 : seg.width * 0.74;
        ctx.globalAlpha = seg.z < 0 ? Math.min(1, 0.55 + seg.specular * 0.5) : 0.42;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Floating orbital data particles
      for (const p of particles) {
        const rr = p.radius * baseScale;
        const px = rr * Math.sin(p.phi) * Math.cos(p.theta + time * 0.18);
        const py = rr * Math.cos(p.phi) * 0.85;
        const pz = rr * Math.sin(p.phi) * Math.sin(p.theta + time * 0.18);
        const rot = rotate3D(px, py, pz, targetTiltX * 0.5, targetTiltY * 0.65, 0);
        const pr = project(rot.x, rot.y, rot.z, cx, cy, fov);
        const twinkle = 0.4 + 0.55 * Math.sin(time * 2.1 + p.phase);

        ctx.fillStyle = p.phase % 2 > 1 ? palette.secondary : '#D8B4FE';
        ctx.globalAlpha = (pr.z < 0 ? 0.75 : 0.25) * twinkle;
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, p.size * pr.scale * baseScale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Central glass HUD ring showing live goal-funded %
      const hudRadius = 56 * baseScale;
      const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, hudRadius);
      coreGrad.addColorStop(0, 'rgba(28, 15, 58, 0.92)');
      coreGrad.addColorStop(1, 'rgba(7, 3, 18, 0.82)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, hudRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(192, 132, 252, 0.24)';
      ctx.lineWidth = 4 * baseScale;
      ctx.beginPath();
      ctx.arc(cx, cy, hudRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Progress arc (Groww emerald if >= 95% funded, violet otherwise)
      const pctClamp = Math.min(1, Math.max(0.04, state.fundedPct / 100));
      ctx.strokeStyle = state.fundedPct >= 95 ? '#00D09C' : palette.primary;
      ctx.lineWidth = 4.6 * baseScale;
      ctx.shadowColor = state.fundedPct >= 95 ? '#00D09C' : palette.primary;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        hudRadius,
        -Math.PI / 2,
        -Math.PI / 2 + pctClamp * Math.PI * 2
      );
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Core text readout
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(24 * baseScale)}px Inter, system-ui, sans-serif`;
      ctx.fillText(`${Math.round(state.fundedPct)}%`, cx, cy - 6 * baseScale);

      ctx.fillStyle = 'rgba(216, 180, 254, 0.85)';
      ctx.font = `600 ${Math.round(9.5 * baseScale)}px "JetBrains Mono", monospace`;
      ctx.fillText('GOAL FUNDED', cx, cy + 16 * baseScale);

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.active = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
    onUserInteract?.('drag_3d');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.rotY += dx * 0.008;
    dragRef.current.rotX = Math.max(-1.0, Math.min(1.0, dragRef.current.rotX + dy * 0.008));
    dragRef.current.velY = dx * 0.004;
    dragRef.current.velX = dy * 0.004;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleDoubleClick = () => {
    pulseRef.current.age = 0;
    dragRef.current.velY += 0.055;
    onUserInteract?.('pulse_3d');
  };

  return (
    <div className="relative h-[340px] sm:h-[400px] lg:h-[440px] w-full select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
        aria-label="Interactive 3D Goal Allocation Sculpture — drag to rotate, double-click to pulse"
      />
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-violet-400/25 bg-[#090414]/80 px-3.5 py-1 text-[11px] font-mono text-violet-200/80 backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-[#00D09C] animate-pulse" />
        <span>Drag 3D Core • Hover • Press Space</span>
      </div>
      {/* Subtle 3D sleeve legend floating badges */}
      <div className="pointer-events-none absolute left-2 top-4 hidden sm:flex flex-col gap-1.5">
        <span className="rounded-full border border-violet-400/30 bg-[#0d061d]/80 px-2.5 py-1 text-[10px] font-mono text-violet-200 backdrop-blur-md">
          EQ {equityPct}%
        </span>
        <span className="rounded-full border border-sky-400/30 bg-[#0d061d]/80 px-2.5 py-1 text-[10px] font-mono text-sky-200 backdrop-blur-md">
          DEBT {debtPct}%
        </span>
        <span className="rounded-full border border-emerald-400/30 bg-[#0d061d]/80 px-2.5 py-1 text-[10px] font-mono text-emerald-200 backdrop-blur-md">
          SAV {savingsPct}%
        </span>
      </div>
    </div>
  );
}
