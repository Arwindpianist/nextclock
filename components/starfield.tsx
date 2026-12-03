"use client";

import { useEffect, useRef } from "react";

type Star = {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  driftX: number;
  driftY: number;
};

/**
 * Ultra-subtle animated starfield on a plain canvas: a sparse field of
 * tiny, low-opacity stars that twinkle gently and drift very slowly
 * downward. Kept deliberately dim (peak alpha 0.5, most far below) so it
 * never distracts on a dark second monitor. Pauses automatically when
 * the tab is hidden (requestAnimationFrame) and renders a single static
 * frame for prefers-reduced-motion users.
 */
export default function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let stars: Star[] = [];
    let width = 0;
    let height = 0;
    let raf = 0;

    const seed = () => {
      // Roughly one star per 14,000 px², capped so 4K stays cheap.
      const count = Math.min(180, Math.floor((width * height) / 14000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.4 + Math.random() * 0.9,
        baseAlpha: 0.1 + Math.random() * 0.35,
        twinkleSpeed: 0.3 + Math.random() * 0.9, // radians per second
        phase: Math.random() * Math.PI * 2,
        driftX: (Math.random() - 0.5) * 1.2, // px per second
        driftY: 1 + Math.random() * 2.5, // gentle downward drift
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reducedMotion) draw(0, 0);
    };

    const draw = (timeMs: number, deltaSeconds: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = timeMs / 1000;
      for (const star of stars) {
        star.x += star.driftX * deltaSeconds;
        star.y += star.driftY * deltaSeconds;
        if (star.y > height + 2) {
          star.y = -2;
          star.x = Math.random() * width;
        }
        if (star.x > width + 2) star.x = -2;
        if (star.x < -2) star.x = width + 2;

        const twinkle = reducedMotion
          ? 1
          : 0.55 + 0.45 * Math.sin(star.phase + t * star.twinkleSpeed);
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(star.baseAlpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }
    };

    let last = performance.now();
    const animate = (timeMs: number) => {
      const delta = Math.min((timeMs - last) / 1000, 0.05);
      last = timeMs;
      draw(timeMs, delta);
      raf = requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener("resize", resize);
    if (!reducedMotion) {
      raf = requestAnimationFrame(animate);
    }

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}
