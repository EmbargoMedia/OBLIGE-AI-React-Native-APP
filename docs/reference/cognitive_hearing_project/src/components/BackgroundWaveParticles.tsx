import React, { useEffect, useRef } from 'react';

/**
 * High-performance ambient bio-acoustic particle wave field
 * Inspired by EMBARGO media "Elevate your Earhealth with Elegance" visual identity
 */
export const BackgroundWaveParticles: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Create 3D-like particle grid with perspective
    const cols = 55;
    const rows = 35;
    let step = 0;

    const render = () => {
      step += 0.015;
      ctx.clearRect(0, 0, width, height);

      // Deep atmospheric violet/purple glow on bottom-left
      const radialGlow = ctx.createRadialGradient(
        width * 0.2,
        height * 0.85,
        10,
        width * 0.35,
        height * 0.8,
        width * 0.65
      );
      radialGlow.addColorStop(0, 'rgba(124, 58, 237, 0.22)');
      radialGlow.addColorStop(0.5, 'rgba(76, 29, 149, 0.12)');
      radialGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = radialGlow;
      ctx.fillRect(0, 0, width, height);

      // Subtle champagne gold shimmer in the middle horizon
      const horizonGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.55,
        20,
        width * 0.5,
        height * 0.6,
        width * 0.5
      );
      horizonGlow.addColorStop(0, 'rgba(212, 175, 55, 0.06)');
      horizonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, 0, width, height);

      // Draw perspective wave particles
      const startY = height * 0.52;
      const waveHeight = height * 0.55;

      for (let r = 0; r < rows; r++) {
        const rowProgress = r / rows; // 0 (horizon/far) to 1 (near)
        // Perspective scaling
        const scale = 0.25 + Math.pow(rowProgress, 1.8) * 1.4;
        const yBase = startY + rowProgress * waveHeight;
        const alpha = 0.15 + rowProgress * 0.75;

        for (let c = 0; c < cols; c++) {
          const colProgress = (c - cols / 2) / (cols / 2); // -1 to 1
          const spreadX = colProgress * (width * 0.65) * (0.3 + rowProgress * 1.1);
          const x = width / 2 + spreadX;

          // Undulating acoustic wave equation
          const waveZ =
            Math.sin(c * 0.25 + step + r * 0.15) * 12 +
            Math.cos(r * 0.3 - step * 1.2) * 10 +
            Math.sin((c + r) * 0.18 + step * 0.8) * 8;

          const y = yBase + waveZ * (0.2 + rowProgress * 0.9);

          // Dot size with depth of field
          const size = Math.max(0.6, scale * (1.1 + (waveZ > 0 ? 0.4 : -0.2)));

          // Color: crisp white mixed with violet and champagne sparkles
          const isGoldSparkle = (c + r * 3) % 17 === 0;
          const isVioletSparkle = (c * 2 + r) % 11 === 0;

          if (isGoldSparkle) {
            ctx.fillStyle = `rgba(229, 195, 146, ${Math.min(1, alpha * 1.1)})`;
          } else if (isVioletSparkle) {
            ctx.fillStyle = `rgba(168, 85, 247, ${Math.min(1, alpha * 0.95)})`;
          } else {
            ctx.fillStyle = `rgba(240, 244, 255, ${alpha * 0.75})`;
          }

          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 opacity-80 bg-[#050508]"
    />
  );
};
