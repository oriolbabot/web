import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [variant, setVariant] = useState<'default' | 'pointer' | 'view' | 'hidden'>('default');
  const [label, setLabel] = useState('');

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const smoothX = useSpring(mouseX, { damping: 28, stiffness: 320, mass: 0.4 });
  const smoothY = useSpring(mouseY, { damping: 28, stiffness: 320, mass: 0.4 });

  useEffect(() => {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return;

    setEnabled(true);
    document.body.classList.add('has-custom-cursor');

    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);

      const target = e.target as HTMLElement | null;
      const cursorEl = target?.closest('[data-cursor]') as HTMLElement | null;
      const interactiveEl = target?.closest('a, button, [role="button"]');

      if (cursorEl) {
        const mode = cursorEl.getAttribute('data-cursor');
        const cursorLabel = cursorEl.getAttribute('data-cursor-label') || '';
        setLabel(cursorLabel);
        if (mode === 'hidden' || mode === 'native') setVariant('hidden');
        else if (mode === 'view') setVariant('view');
        else setVariant('pointer');
      } else if (interactiveEl) {
        setLabel('');
        setVariant('pointer');
      } else {
        setLabel('');
        setVariant('default');
      }
    };

    const handleLeave = () => {
      mouseX.set(-100);
      mouseY.set(-100);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [mouseX, mouseY]);

  if (!enabled) return null;

  const size = variant === 'view' ? 76 : variant === 'pointer' ? 40 : variant === 'hidden' ? 0 : 12;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[100] flex items-center justify-center rounded-full"
      style={{
        x: smoothX,
        y: smoothY,
        translateX: '-50%',
        translateY: '-50%',
      }}
      animate={{
        width: size,
        height: size,
        opacity: variant === 'hidden' ? 0 : 1,
        backgroundColor:
          variant === 'view'
            ? '#966D31'
            : variant === 'pointer'
              ? 'rgba(181, 74, 40, 0.14)'
              : '#1A1613',
        border:
          variant === 'pointer'
            ? '1px solid rgba(181, 74, 40, 0.65)'
            : '1px solid transparent',
      }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {variant === 'view' && (
        <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#F3EFE7]">
          {label || 'VIEW'}
        </span>
      )}
    </motion.div>
  );
}
