"use client";

import { useEffect, useRef } from 'react';

interface SparkEffectProps {
  amount?: number;
  speed?: number;
  lifetime?: number;
  direction?: { x: number; y: number };
  size?: [number, number];
  maxopacity?: number;
  color?: string;
  randColor?: boolean;
  acceleration?: [number, number];
}

export function SparkEffect({
  amount = 5000,
  speed = 0.05,
  lifetime = 200,
  direction = { x: -0.5, y: 1 },
  size = [2, 2],
  maxopacity = 1,
  color = '150, 150, 150',
  randColor = true,
  acceleration = [5, 40],
}: SparkEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const isMobile = window.innerWidth < 520;
    const OPT = {
      amount,
      speed: isMobile ? 0.05 : speed,
      lifetime,
      direction,
      size,
      maxopacity,
      color: isMobile ? '150, 150, 150' : color,
      randColor,
      acceleration,
    };

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let sparks: Array<{
      x: number; y: number; age: number; acceleration: number;
      color: string; opacity: number;
    }> = [];
    let animId = 0;
    let intervalId: number;

    function setCanvasWidth() {
      if (!ctx) return;
      ctx.canvas.width = window.innerWidth;
      ctx.canvas.height = window.innerHeight;
    }

    function rand(min: number, max: number) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function addSpark() {
      const x = rand(-200, window.innerWidth + 200);
      const y = rand(-200, window.innerHeight + 200);
      sparks.push({
        x, y, age: 0,
        acceleration: rand(OPT.acceleration[0], OPT.acceleration[1]),
        color: OPT.randColor ? `${rand(0,255)},${rand(0,255)},${rand(0,255)}` : OPT.color,
        opacity: OPT.maxopacity,
      });
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        if (s.opacity <= 0) { sparks.splice(i, 1); continue; }
        const x = s.x; const y = s.y;
        s.x += (OPT.speed * OPT.direction.x * s.acceleration) / 2;
        s.y += (OPT.speed * OPT.direction.y * s.acceleration) / 2;
        s.opacity = OPT.maxopacity - ++s.age / OPT.lifetime;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${s.color}, ${s.opacity})`;
        ctx.rect(x, y, OPT.size[0], OPT.size[1]);
        ctx.fill();
      }
      animId = window.requestAnimationFrame(draw);
    }

    setCanvasWidth();
    intervalId = window.setInterval(() => {
      if (sparks.length < OPT.amount) addSpark();
    }, 1000 / OPT.amount) as unknown as number;
    animId = window.requestAnimationFrame(draw);

    window.addEventListener('resize', setCanvasWidth);
    return () => {
      window.removeEventListener('resize', setCanvasWidth);
      cancelAnimationFrame(animId);
      clearInterval(intervalId);
    };
  }, [amount, speed, lifetime, direction, size, maxopacity, color, randColor, acceleration]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        width: '100%',
        height: '100%',
        top: 0,
        left: 0,
        background: 'transparent',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
}
