"use client";
import { useEffect, useRef } from "react";

/**
 * Dots that rise slowly and lean toward the pointer.
 * Adapted from Magic UI's Particles (`@magicui/particles` in the shadcn registry): the pointer is
 * tracked without re-rendering React, and `still` draws a single frame for reduced motion.
 */
export function Particles({ color, quantity = 110, still = false, className }: { color: string; quantity?: number; still?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let dots: { x: number; y: number; r: number; alpha: number; dx: number; dy: number; pull: number; ox: number; oy: number }[] = [];
    const pointer = { x: -10_000, y: -10_000 };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color;
      for (const d of dots) {
        ctx.globalAlpha = d.alpha;
        ctx.beginPath();
        ctx.arc(d.x + d.ox, d.y + d.oy, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Fewer dots on a phone, for the battery.
      dots = Array.from({ length: width < 640 ? Math.round(quantity / 2) : quantity }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 1.8,
        alpha: 0.3 + Math.random() * 0.6,
        dx: (Math.random() - 0.5) * 0.35,
        dy: -(0.15 + Math.random() * 0.45),
        pull: 0.02 + Math.random() * 0.06,
        ox: 0,
        oy: 0,
      }));
      draw();
    };

    const step = () => {
      for (const d of dots) {
        d.x += d.dx;
        d.y += d.dy;
        if (d.y < -5) {
          d.y = height + 5;
          d.x = Math.random() * width;
        }
        if (d.x < -5) d.x = width + 5;
        if (d.x > width + 5) d.x = -5;
        const near = Math.hypot(pointer.x - d.x, pointer.y - d.y) < 170;
        d.ox += ((near ? (pointer.x - d.x) * 0.4 : 0) - d.ox) * d.pull;
        d.oy += ((near ? (pointer.y - d.y) * 0.4 : 0) - d.oy) * d.pull;
      }
      draw();
      frame = requestAnimationFrame(step);
    };

    const move = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    resize();
    if (!still) frame = requestAnimationFrame(step);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
    };
  }, [color, quantity, still]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
