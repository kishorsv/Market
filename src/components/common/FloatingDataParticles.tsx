import React, { useEffect, useRef } from 'react';

interface FloatingDataParticlesProps {
  count?: number;
  className?: string;
  speed?: number;
}

export const FloatingDataParticles: React.FC<FloatingDataParticlesProps> = ({
  count = 28,
  className = '',
  speed = 0.5,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Respect reduced motion
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 400);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || 400;
    };

    window.addEventListener('resize', handleResize);

    // Particle pool with streaming trajectories
    const particles = Array.from({ length: count }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.8 + 0.8,
      speedX: (Math.random() * 0.6 + 0.3) * speed,
      speedY: (Math.sin(Math.random() * Math.PI * 2) * 0.25) * speed,
      opacity: Math.random() * 0.45 + 0.15,
      color: Math.random() > 0.45 ? 'rgba(59, 130, 246,' : Math.random() > 0.5 ? 'rgba(6, 182, 212,' : 'rgba(139, 92, 246,',
      pulse: Math.random() * Math.PI,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.pulse += 0.02;

        // Wrap around horizontally & vertically
        if (p.x > width) p.x = 0;
        if (p.x < 0) p.x = width;
        if (p.y > height) p.y = 0;
        if (p.y < 0) p.y = height;

        const dynamicAlpha = Math.max(0.08, p.opacity + Math.sin(p.pulse) * 0.15);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color} ${dynamicAlpha})`;
        ctx.shadowBlur = p.size * 3;
        ctx.shadowColor = `${p.color} 0.6)`;
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [count, speed]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 pointer-events-none select-none z-0 ${className}`}
    />
  );
};

export default FloatingDataParticles;
