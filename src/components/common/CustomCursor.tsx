import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

export const CustomCursor: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [cursorType, setCursorType] = useState<'default' | 'pointer' | 'chart'>('default');

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Smooth springs for outer ring
  const springConfig = { damping: 25, stiffness: 300, mass: 0.5 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  useEffect(() => {
    // Only run on devices with fine pointer (mouse/trackpad), not touch
    if (typeof window === 'undefined') return;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || prefersReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!isVisible) setIsVisible(true);

      // Detect cursor context
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (target.closest('[data-cursor="chart"]') || target.closest('svg.d3-chart-svg')) {
        setCursorType('chart');
      } else if (
        target.closest('button') ||
        target.closest('a') ||
        target.closest('[role="button"]') ||
        target.closest('[data-cursor="pointer"]') ||
        target.tagName === 'INPUT' ||
        target.tagName === 'SELECT'
      ) {
        setCursorType('pointer');
      } else {
        setCursorType('default');
      }
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [isVisible, mouseX, mouseY]);

  if (!isVisible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden select-none hidden lg:block">
      {/* Outer blurred glow ring */}
      <motion.div
        style={{
          x: smoothX,
          y: smoothY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          width: cursorType === 'pointer' ? 44 : cursorType === 'chart' ? 36 : 28,
          height: cursorType === 'pointer' ? 44 : cursorType === 'chart' ? 36 : 28,
          borderColor: cursorType === 'pointer' ? 'rgba(59, 130, 246, 0.6)' : cursorType === 'chart' ? 'rgba(139, 92, 246, 0.6)' : 'rgba(255, 255, 255, 0.25)',
          backgroundColor: cursorType === 'pointer' ? 'rgba(59, 130, 246, 0.08)' : cursorType === 'chart' ? 'rgba(139, 92, 246, 0.08)' : 'transparent',
        }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="fixed rounded-full border border-white/20 backdrop-blur-[1px] shadow-sm pointer-events-none"
      />

      {/* Inner precise dot */}
      <motion.div
        style={{
          x: mouseX,
          y: mouseY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: cursorType === 'pointer' ? 1.5 : 1,
          backgroundColor: cursorType === 'pointer' ? '#3B82F6' : cursorType === 'chart' ? '#8B5CF6' : '#FFFFFF',
        }}
        transition={{ duration: 0.12 }}
        className="fixed w-1.5 h-1.5 rounded-full pointer-events-none shadow-sm shadow-blue-400/80"
      />
    </div>
  );
};

export default CustomCursor;
