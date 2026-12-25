import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  animate,
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValue,
  useTransform,
} from 'framer-motion';
import { ArrowUpRight, ChevronUp, Maximize2, Play, X } from 'lucide-react';
import { ARCHIVE_THEMES, Lang, TranslationContent } from '../data/content';
import { Turrons2026Showcase } from './Turrons2026Showcase';

interface ArchiveShowcaseProps {
  lang: Lang;
  t: TranslationContent['archive'];
}

const NON_SPLIT_WORDS = new Set([
  'THE', 'A', 'AN', 'OF', 'IN', 'ON', 'AT', 'TO',
  'EL', 'LA', 'ELS', 'LES', 'UN', 'UNA', 'DE', 'DEL', 'DELS', 'D', 'L',
  'LO', 'LOS', 'LAS', 'Y', 'E', 'EN', 'CON',
  'LE', 'DU', 'DES', 'AU', 'AUX', 'ET', 'À',
]);

function splitPhotoHeadline(headline: string): [string, string | null] {
  const words = headline.trim().split(/\s+/);
  if (words.length !== 2) return [headline, null];

  const [first, second] = words;
  const cleanFirst = first.replace(/['’]/g, '').toUpperCase();
  const cleanSecond = second.replace(/['’]/g, '').toUpperCase();

  if (
    NON_SPLIT_WORDS.has(cleanFirst) ||
    NON_SPLIT_WORDS.has(cleanSecond) ||
    /^\d/.test(cleanFirst) ||
    /^\d/.test(cleanSecond)
  ) {
    return [headline, null];
  }

  return [first, second];
}

export function ArchiveShowcase({ lang, t }: ArchiveShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const mobileStageRef = useRef<HTMLDivElement>(null);

  // Direct DOM refs for 120fps zero-re-render Aristide Benoist rAF lerp loop (Desktop + Mobile)
  const sliceRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | HTMLVideoElement | null)[]>([]);
  const tickRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const counterNumRef = useRef<HTMLSpanElement>(null);
  const hoveredIdxRef = useRef<number | null>(null);

  // Mobile pure-GPU virtual touch inertia refs (identical physics to desktop, zero React re-renders)
  const mobileTargetRef = useRef(0);
  const mobileCurrentRef = useRef(0);
  const mobileIsDraggingRef = useRef(false);
  const lastDragEndRef = useRef(0);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showTurronsSpecial, setShowTurronsSpecial] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);

  // Bespoke Aristide Cinema Video state (pure borderless playback)
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showRevealVideo, setShowRevealVideo] = useState(false);
  // Track whether user navigated directly between already-open slides (avoids off-screen layoutId FLIP collapse!)
  const [isSwitchingSlide, setIsSwitchingSlide] = useState(false);
  const [isMobileVideoFullscreen, setIsMobileVideoFullscreen] = useState(false);

  // Choreographed Aristide-style mobile unfold/fold & swipe-up close motion values (120fps pure GPU, pixel-exact rect matching)
  const isClosingRef = useRef(false);
  const closeAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const modalMediaRef = useRef<HTMLDivElement>(null);
  const mobileFoldTargetRef = useRef({
    dx: 0,
    dy: 0,
    scale: 1,
    insetX: 150,
    insetY: 0,
  });
  const touchStartRef = useRef<{
    x: number;
    y: number;
    lastX: number;
    lastY: number;
    lastT: number;
    vx: number;
    vy: number;
    axis: 'none' | 'x' | 'y';
  } | null>(null);

  const closeProgress = useMotionValue(0);
  const swipeX = useMotionValue(0);

  const backdropOpacity = useTransform(closeProgress, [0, 0.88, 1], [1, 0.08, 0]);
  const chromeOpacity = useTransform(closeProgress, [0, 0.36], [1, 0]);
  const chromeUpY = useTransform(closeProgress, [0, 0.42], [0, -18]);
  const chromeDownY = useTransform(closeProgress, [0, 0.42], [0, 14]);
  const mediaClipPath = useTransform(closeProgress, (p) => {
    const t = mobileFoldTargetRef.current;
    const iy = (t.insetY * p).toFixed(2);
    const ix = (t.insetX * p).toFixed(2);
    return `inset(${iy}px ${ix}px ${iy}px ${ix}px)`;
  });
  const mediaScale = useTransform(closeProgress, (p) => 1 + (mobileFoldTargetRef.current.scale - 1) * p);
  const mediaY = useTransform(closeProgress, (p) => mobileFoldTargetRef.current.dy * p);
  const mediaX = useTransform([closeProgress, swipeX], (latest: number[]) => {
    const p = latest[0] ?? 0;
    const sx = latest[1] ?? 0;
    return mobileFoldTargetRef.current.dx * p + sx;
  });

  const measureMobileFoldTarget = (idx: number) => {
    const sliceEl = sliceRefs.current[idx];
    const mediaEl = modalMediaRef.current;
    if (!sliceEl || !mediaEl) return;

    const sliceRect = sliceEl.getBoundingClientRect();
    const mediaRect = mediaEl.getBoundingClientRect();
    if (sliceRect.width <= 0 || mediaRect.width <= 0 || mediaRect.height <= 0) return;

    // If the vertical slice is slightly taller than the modal photo (e.g. split 2-word title photos),
    // gently scale up to match exact slice height while clipping cleanly to exact slice width!
    const targetScale = Math.max(1, sliceRect.height / mediaRect.height);
    const insetX = Math.max(0, (mediaRect.width - sliceRect.width / targetScale) / 2);
    const insetY = Math.max(0, (mediaRect.height - sliceRect.height / targetScale) / 2);
    const dx = sliceRect.left + sliceRect.width / 2 - (mediaRect.left + mediaRect.width / 2);
    const dy = sliceRect.top + sliceRect.height / 2 - (mediaRect.top + mediaRect.height / 2);

    mobileFoldTargetRef.current = { dx, dy, scale: targetScale, insetX, insetY };
  };

  const openFromStrip = (idx: number) => {
    closeAnimRef.current?.stop();
    isClosingRef.current = false;
    closeProgress.set(0);
    swipeX.set(0);
    setIsSwitchingSlide(false);
    setSelectedIdx(idx);
  };

  const switchToSlide = (idxOrUpdater: number | ((prev: number | null) => number | null)) => {
    if (isClosingRef.current) return;
    setIsSwitchingSlide(true);
    setSelectedIdx(idxOrUpdater);
  };

  const items = t.items;
  const activeItem = selectedIdx !== null ? items[selectedIdx] : null;
  const activeTheme =
    activeItem && ARCHIVE_THEMES[activeItem.id]
      ? ARCHIVE_THEMES[activeItem.id]
      : ARCHIVE_THEMES['grand-hyatt'];
  const activeMetaLabels =
    activeItem?.category === 'story' ||
    activeItem?.category === 'show' ||
    activeItem?.category === 'gala'
      ? t.storyMetaLabels
      : activeItem && activeItem.category !== 'career'
        ? t.creationMetaLabels
        : t.metaLabels;
  const activeVideoSrc = activeItem?.video ?? (showRevealVideo ? activeItem?.revealVideo : undefined);
  const isVideoEntry = Boolean(activeVideoSrc);
  const [topHeadline, bottomHeadline] = activeItem
    ? activeItem.photoHeadline ?? splitPhotoHeadline(activeItem.titleLines[0])
    : ['', null];
  const isSplitPhotoHeadline = !isVideoEntry && bottomHeadline !== null;
  const prevItem =
    selectedIdx !== null ? items[(selectedIdx - 1 + items.length) % items.length] : null;
  const nextItem =
    selectedIdx !== null ? items[(selectedIdx + 1) % items.length] : null;

  const closeModal = () => {
    if (isClosingRef.current) return;

    if (!isDesktop && selectedIdx !== null) {
      isClosingRef.current = true;
      if (closeProgress.get() < 0.02) {
        measureMobileFoldTarget(selectedIdx);
      }
      const current = closeProgress.get();
      const remainingDuration = Math.max(0.18, Math.min(0.36, (1 - current) * 0.4));

      closeAnimRef.current?.stop();
      closeAnimRef.current = animate(closeProgress, 1, {
        duration: remainingDuration,
        ease: [0.22, 1, 0.36, 1],
      });

      void closeAnimRef.current.then(() => {
        if (!isClosingRef.current) return;
        setShowRevealVideo(false);
        setSelectedIdx(null);
      });
      return;
    }

    closeProgress.set(0);
    swipeX.set(0);
    setShowRevealVideo(false);
    setIsSwitchingSlide(false);
    setSelectedIdx(null);
  };

  useEffect(() => {
    setShowRevealVideo(false);
    setIsMobileVideoFullscreen(false);
  }, [selectedIdx]);

  useEffect(() => {
    hoveredIdxRef.current = hoveredIdx;
  }, [hoveredIdx]);

  useEffect(() => {
    const update = () => setIsDesktop(window.innerWidth >= 1024);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const sliceWidth = isDesktop ? 78 : 64;
  const sliceGap = isDesktop ? 12 : 10;
  const stepPx = sliceWidth + sliceGap;
  const totalTravel = (items.length - 1) * stepPx;

  // =========================================================================
  // PURE GPU 120FPS ARISTIDE BENOIST LERP ENGINE (Desktop & Mobile)
  // Frame-rate-independent exponential damping (60Hz / 120Hz ProMotion)
  // Zero React re-renders during scroll or touch swipe!
  // =========================================================================
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let desktopCurrent = 0;
    let desktopInitialized = false;
    let lastCounterIdx = -1;

    // Clamp mobile virtual scroll cleanly if viewport resized & clear inline filter on desktop
    mobileTargetRef.current = Math.min(totalTravel, Math.max(0, mobileTargetRef.current));
    mobileCurrentRef.current = Math.min(totalTravel, Math.max(0, mobileCurrentRef.current));
    if (isDesktop) {
      imgRefs.current.forEach((imgEl) => {
        if (imgEl) imgEl.style.filter = '';
      });
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const track = trackRef.current;

      if (isDesktop) {
        const section = sectionRef.current;
        if (section && track) {
          const rect = section.getBoundingClientRect();
          const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
          const rawProgress = Math.min(1, Math.max(0, -rect.top / scrollable));

          if (!desktopInitialized) {
            desktopCurrent = rawProgress;
            desktopInitialized = true;
          } else {
            const damp = 1 - Math.exp(-5.4 * dt);
            desktopCurrent += (rawProgress - desktopCurrent) * damp;
            if (Math.abs(rawProgress - desktopCurrent) < 0.00005) {
              desktopCurrent = rawProgress;
            }
          }

          const vel = rawProgress - desktopCurrent;
          const clampedVel = Math.max(-0.22, Math.min(0.22, vel));
          const speedMag = Math.min(1, Math.abs(vel) * 14);
          const rotateY = -clampedVel * 115;
          const skewY = -clampedVel * 14;
          const centerFloat = desktopCurrent * (items.length - 1);
          const activeCenterIdx = Math.min(
            items.length - 1,
            Math.max(0, Math.round(centerFloat))
          );

          const xOffset = -desktopCurrent * totalTravel;
          track.style.transform = `translate3d(${xOffset.toFixed(2)}px, 0, 0)`;

          const hIdx = hoveredIdxRef.current;

          for (let i = 0; i < items.length; i++) {
            const sliceEl = sliceRefs.current[i];
            const imgEl = imgRefs.current[i];
            const tickEl = tickRefs.current[i];

            if (sliceEl) {
              const dist = Math.abs(i - centerFloat);
              const waveScaleY =
                1 +
                speedMag *
                  (0.075 * Math.max(0, 1 - dist * 0.45) - 0.055 * Math.min(1, dist * 0.35));

              sliceEl.style.transform = `translate3d(0, 0, 0) rotateY(${rotateY.toFixed(2)}deg) skewY(${skewY.toFixed(2)}deg) scale3d(1, ${waveScaleY.toFixed(4)}, 1)`;
              sliceEl.style.zIndex = hIdx === i ? '20' : '1';
            }

            if (imgEl) {
              const imgShift = Math.max(-14, Math.min(14, (i - centerFloat) * 4.5));
              imgEl.style.transform = `translate3d(${imgShift.toFixed(2)}px, 0, 0) scale(1.12)`;
            }

            if (tickEl) {
              const isTickActive = hIdx !== null ? hIdx === i : activeCenterIdx === i;
              tickEl.style.height = isTickActive ? '20px' : '12px';
              tickEl.style.backgroundColor = isTickActive ? '#E5B974' : 'rgba(241, 230, 212, 0.28)';
            }
          }

          const displayIdx = hIdx !== null ? hIdx : activeCenterIdx;
          if (counterNumRef.current && displayIdx !== lastCounterIdx) {
            lastCounterIdx = displayIdx;
            counterNumRef.current.textContent = String(displayIdx + 1).padStart(2, '0');
          }
        }
      } else if (track) {
        // MOBILE / IPAD: Exact same Aristide Benoist exponential lerp inertia driven by horizontal touch flick!
        const target = mobileTargetRef.current;
        const prevCurrent = mobileCurrentRef.current;
        const lambda = mobileIsDraggingRef.current ? 18 : 5.4;
        const damp = 1 - Math.exp(-lambda * dt);
        let nextCurrent = prevCurrent + (target - prevCurrent) * damp;
        if (!mobileIsDraggingRef.current && Math.abs(target - nextCurrent) < 0.08) {
          nextCurrent = target;
        }
        mobileCurrentRef.current = nextCurrent;

        const velPxPerSec = (nextCurrent - prevCurrent) / dt;
        const normVel = Math.max(-0.24, Math.min(0.24, velPxPerSec / Math.max(1, totalTravel * 1.45)));
        const speedMag = Math.min(1, Math.abs(normVel) * 11);
        const rotateY = -normVel * 112;
        const skewY = -normVel * 11;

        const centerFloat = nextCurrent / Math.max(1, stepPx);
        const activeCenterIdx = Math.min(
          items.length - 1,
          Math.max(0, Math.round(centerFloat))
        );

        track.style.transform = `translate3d(${(-nextCurrent).toFixed(2)}px, 0, 0)`;

        for (let i = 0; i < items.length; i++) {
          const sliceEl = sliceRefs.current[i];
          const imgEl = imgRefs.current[i];
          const tickEl = tickRefs.current[i];

          const dist = Math.abs(i - centerFloat);
          const focus = Math.max(0, 1 - dist * 1.08);
          const smoothFocus = focus * focus * (3 - 2 * focus); // smoothstep

          if (sliceEl) {
            const waveScaleY =
              1 +
              speedMag *
                (0.07 * Math.max(0, 1 - dist * 0.45) - 0.045 * Math.min(1, dist * 0.35));

            sliceEl.style.transform = `translate3d(0, 0, 0) rotateY(${rotateY.toFixed(2)}deg) skewY(${skewY.toFixed(2)}deg) scale3d(1, ${waveScaleY.toFixed(4)}, 1)`;
            sliceEl.style.zIndex = smoothFocus > 0.35 ? '20' : '1';
          }

          if (imgEl) {
            const imgShift = Math.max(-12, Math.min(12, (i - centerFloat) * 4.2));
            const gray = Math.min(1, Math.max(0, 1 - smoothFocus));
            const contrast = 1.03 + gray * 0.04;
            const brightness = 1.02 - gray * 0.07;

            imgEl.style.transform = `translate3d(${imgShift.toFixed(2)}px, 0, 0) scale(1.1)`;
            imgEl.style.filter = `grayscale(${gray.toFixed(3)}) contrast(${contrast.toFixed(3)}) brightness(${brightness.toFixed(3)})`;
          }

          if (tickEl) {
            const isTickActive = activeCenterIdx === i;
            tickEl.style.height = isTickActive ? '20px' : '12px';
            tickEl.style.backgroundColor = isTickActive ? '#E5B974' : 'rgba(241, 230, 212, 0.28)';
          }
        }

        if (counterNumRef.current && activeCenterIdx !== lastCounterIdx) {
          lastCounterIdx = activeCenterIdx;
          counterNumRef.current.textContent = String(activeCenterIdx + 1).padStart(2, '0');
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isDesktop, items.length, stepPx, totalTravel]);

  // Native non-passive touch physics on mobile #work stage:
  // - Horizontal drag locks page vertically ("clavada") + glides track with silky flick momentum
  // - Vertical drag passes cleanly to Lenis inertial scroll!
  useEffect(() => {
    if (isDesktop) return;
    const stage = mobileStageRef.current;
    if (!stage) return;

    type LenisTouchEvent = TouchEvent & { lenisStopPropagation?: boolean };

    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastT = 0;
    let movedPx = 0;
    let vx = 0;
    let axis: 'none' | 'x' | 'y' = 'none';

    const onTouchStart = (e: TouchEvent) => {
      const t0 = e.touches[0];
      if (!t0) return;
      startX = t0.clientX;
      startY = t0.clientY;
      lastX = t0.clientX;
      lastT = performance.now();
      movedPx = 0;
      vx = 0;
      axis = 'none';
      // Gently catch any coasting glide where the finger lands
      mobileTargetRef.current = Math.min(totalTravel, Math.max(0, mobileCurrentRef.current));
    };

    const onTouchMove = (e: TouchEvent) => {
      const t0 = e.touches[0];
      if (!t0) return;
      const now = performance.now();
      const dxTotal = t0.clientX - startX;
      const dyTotal = t0.clientY - startY;
      movedPx = Math.max(movedPx, Math.hypot(dxTotal, dyTotal));

      if (axis === 'none' && movedPx > 6) {
        axis = Math.abs(dxTotal) >= Math.abs(dyTotal) ? 'x' : 'y';
        if (axis === 'x') {
          mobileIsDraggingRef.current = true;
        }
      }

      if (axis === 'x') {
        (e as LenisTouchEvent).lenisStopPropagation = true;
        if (e.cancelable) e.preventDefault();

        const deltaX = t0.clientX - lastX;
        const dtMs = Math.max(4, now - lastT);
        vx = vx * 0.45 + (deltaX / dtMs) * 0.55;

        const curr = mobileTargetRef.current;
        const atEdge = (curr <= 0 && deltaX > 0) || (curr >= totalTravel && deltaX < 0);
        const mult = atEdge ? 0.28 : 1.18;
        mobileTargetRef.current = curr - deltaX * mult;
      }

      lastX = t0.clientX;
      lastT = now;
    };

    const onTouchEnd = (e: TouchEvent) => {
      const wasHorizontal = axis === 'x';
      mobileIsDraggingRef.current = false;

      if (wasHorizontal) {
        (e as LenisTouchEvent).lenisStopPropagation = true;
        // Inject buttery Aristide flick momentum
        const projected = mobileTargetRef.current - vx * 290;
        mobileTargetRef.current = Math.min(totalTravel, Math.max(0, projected));
      } else {
        mobileTargetRef.current = Math.min(totalTravel, Math.max(0, mobileTargetRef.current));
      }

      if (movedPx > 10) {
        lastDragEndRef.current = performance.now();
      }
      axis = 'none';
    };

    stage.addEventListener('touchstart', onTouchStart, { passive: true });
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    stage.addEventListener('touchend', onTouchEnd, { passive: true });
    stage.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      mobileIsDraggingRef.current = false;
      stage.removeEventListener('touchstart', onTouchStart);
      stage.removeEventListener('touchmove', onTouchMove);
      stage.removeEventListener('touchend', onTouchEnd);
      stage.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [isDesktop, totalTravel]);

  // Synchronously align mobile filmstrip behind modal, measure pixel-exact slice target rect,
  // and unfold smoothly from the slice on initial open (zero layoutId jump, zero vertical hop!)
  useLayoutEffect(() => {
    if (isDesktop || selectedIdx === null) return;

    const target = selectedIdx * stepPx;
    mobileTargetRef.current = target;
    mobileCurrentRef.current = target;
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${(-target).toFixed(2)}px, 0, 0)`;
    }

    // Measure while resting at closeProgress = 0 so modalMediaRef reports its exact natural rect
    closeAnimRef.current?.stop();
    closeProgress.set(0);
    measureMobileFoldTarget(selectedIdx);

    if (!isSwitchingSlide) {
      closeProgress.set(1);
      closeAnimRef.current = animate(closeProgress, 0, {
        duration: 0.42,
        ease: [0.22, 1, 0.36, 1],
      });
    }
  }, [isDesktop, selectedIdx, stepPx, isSwitchingSlide, showRevealVideo]);

  // Keyboard navigation + Desktop Scroll-Up to Exit (exact Aristide video — NO Close button!)
  useEffect(() => {
    if (selectedIdx === null) return;
    const openedAt = Date.now();
    let wheelCooldown = 0;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
      else if (e.key === 'ArrowRight')
        switchToSlide((i) => (i === null ? null : (i + 1) % items.length));
      else if (e.key === 'ArrowLeft')
        switchToSlide((i) => (i === null ? null : (i - 1 + items.length) % items.length));
      else if (e.key === ' ' && activeVideoSrc && videoRef.current) {
        e.preventDefault();
        if (videoRef.current.paused) {
          void videoRef.current.play();
        } else {
          videoRef.current.pause();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      const now = Date.now();
      if (now - openedAt < 320) return;

      if (Math.abs(e.deltaY) >= Math.abs(e.deltaX) && Math.abs(e.deltaY) > 14) {
        e.preventDefault();
        closeModal();
        return;
      }

      if (Math.abs(e.deltaX) > 28 && now - wheelCooldown > 380) {
        e.preventDefault();
        wheelCooldown = now;
        if (e.deltaX > 0) {
          switchToSlide((i) => (i === null ? null : (i + 1) % items.length));
        } else {
          switchToSlide((i) => (i === null ? null : (i - 1 + items.length) % items.length));
        }
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
    };
  }, [selectedIdx, items.length, activeVideoSrc]);

  // Auto-play cinema video when opened (pure film starts with sound; creation behind-the-scenes reveal starts muted)
  useEffect(() => {
    const vid = videoRef.current;
    if (!activeVideoSrc || !vid) return;

    const preferMuted = Boolean(!activeItem?.video && showRevealVideo);
    vid.currentTime = 0;
    vid.muted = preferMuted;

    const startPlayback = async () => {
      try {
        await vid.play();
      } catch {
        vid.muted = true;
        try {
          await vid.play();
        } catch {
          // Ignore autoplay block
        }
      }
    };

    void startPlayback();

    return () => {
      vid.pause();
    };
  }, [activeItem?.id, activeItem?.video, activeVideoSrc, showRevealVideo]);

  // Resume seamless loop playback when exiting native iOS / Android fullscreen player
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !activeVideoSrc) return;
    const onExitFs = () => {
      if (!document.fullscreenElement && vid.paused) {
        void vid.play().catch(() => {});
      }
    };
    vid.addEventListener('webkitendfullscreen', onExitFs);
    document.addEventListener('fullscreenchange', onExitFs);
    return () => {
      vid.removeEventListener('webkitendfullscreen', onExitFs);
      document.removeEventListener('fullscreenchange', onExitFs);
    };
  }, [activeVideoSrc, selectedIdx]);

  const handleVideoTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.muted) {
      vid.muted = false;
    }
    if (vid.paused) {
      void vid.play();
    }
  };

  // Mobile native fullscreen (iOS Safari webkitEnterFullscreen -> Android requestFullscreen -> full-viewport fallback)
  const handleVideoFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    const vid = videoRef.current as
      | (HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
          webkitRequestFullscreen?: () => Promise<void> | void;
        })
      | null;
    if (!vid) return;

    vid.muted = false;
    if (vid.paused) {
      void vid.play().catch(() => {});
    }

    try {
      if (typeof vid.webkitEnterFullscreen === 'function') {
        vid.webkitEnterFullscreen();
        return;
      }
      if (typeof vid.requestFullscreen === 'function') {
        void vid.requestFullscreen().catch(() => {
          setIsMobileVideoFullscreen(true);
        });
        return;
      }
      if (typeof vid.webkitRequestFullscreen === 'function') {
        void vid.webkitRequestFullscreen();
        return;
      }
    } catch {
      // Fallback to clean edge-to-edge full-viewport video overlay
    }
    setIsMobileVideoFullscreen(true);
  };

  const formatNum = (n: number) => String(n + 1).padStart(2, '0');

  const renderSpacedLine = (text: string) =>
    text.split('').map((ch, idx) => (
      <span key={`${ch}-${idx}`} className={ch === ' ' ? 'inline-block w-[0.32em]' : ''}>
        {ch}
      </span>
    ));

  // Mobile touch gestures inside expanded dialog (Aristide-style 1:1 fluid swipe UP fold-to-slice, swipe LEFT/RIGHT to browse)
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isClosingRef.current) return;
    const t0 = e.touches[0];
    if (!t0) return;
    closeAnimRef.current?.stop();
    if (!isDesktop && selectedIdx !== null && closeProgress.get() < 0.02) {
      measureMobileFoldTarget(selectedIdx);
    }
    const now = performance.now();
    touchStartRef.current = {
      x: t0.clientX,
      y: t0.clientY,
      lastX: t0.clientX,
      lastY: t0.clientY,
      lastT: now,
      vx: 0,
      vy: 0,
      axis: 'none',
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isClosingRef.current) return;
    const start = touchStartRef.current;
    const t0 = e.touches[0];
    if (!start || !t0) return;

    const now = performance.now();
    const dtMs = Math.max(4, now - start.lastT);
    const dx = t0.clientX - start.x;
    const dy = t0.clientY - start.y;

    start.vx = start.vx * 0.45 + ((t0.clientX - start.lastX) / dtMs) * 0.55;
    start.vy = start.vy * 0.45 + ((t0.clientY - start.lastY) / dtMs) * 0.55;
    start.lastX = t0.clientX;
    start.lastY = t0.clientY;
    start.lastT = now;

    if (start.axis === 'none' && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      start.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
    }

    if (start.axis === 'y') {
      const progress = dy < 0 ? Math.min(1, Math.max(0, -dy / 220)) : 0;
      closeProgress.set(progress);
    } else if (start.axis === 'x') {
      swipeX.set(Math.max(-56, Math.min(56, dx * 0.34)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isClosingRef.current) return;
    const start = touchStartRef.current;
    const t0 = e.changedTouches[0];
    touchStartRef.current = null;

    if (!start || !t0) {
      animate(closeProgress, 0, { type: 'spring', stiffness: 420, damping: 36 });
      animate(swipeX, 0, { type: 'spring', stiffness: 420, damping: 36 });
      return;
    }

    const dx = t0.clientX - start.x;
    const dy = t0.clientY - start.y;

    if (start.axis === 'y') {
      const shouldDismiss = dy < -52 || (dy < -18 && start.vy < -0.3);
      if (shouldDismiss) {
        closeModal();
      } else {
        closeAnimRef.current = animate(closeProgress, 0, {
          type: 'spring',
          stiffness: 420,
          damping: 36,
        });
      }
      return;
    }

    animate(swipeX, 0, { type: 'spring', stiffness: 420, damping: 34 });

    if (
      start.axis === 'x' &&
      (Math.abs(dx) > 44 || (Math.abs(dx) > 16 && Math.abs(start.vx) > 0.32)) &&
      selectedIdx !== null
    ) {
      if (dx < 0) {
        switchToSlide((selectedIdx + 1) % items.length);
      } else {
        switchToSlide((selectedIdx - 1 + items.length) % items.length);
      }
    }
  };

  return (
    <LayoutGroup>
      <section
        id="work"
        ref={sectionRef}
        data-cursor="native"
        className="relative border-t border-[#E5B974]/14 bg-[#1D130E] text-[#F1E6D4]"
      >
        {/* ================================================================
            EXACT ARISTIDE BENOIST FILMSTRIP — VELVET DARK CHOCOLATE STAGE
            - Desktop: 120fps pure-GPU rAF lerp engine (0 React re-renders!)
                       B&W strictly by default — full color ONLY on mouse hover!
            - Mobile/iPad: Single screen height, same 120fps pure-GPU Aristide
                           exponential lerp inertia & 3D wave driven by horizontal
                           finger glide while vertical scroll stays pinned!
           ================================================================ */}
        <div
          className="relative"
          style={isDesktop ? { height: `${Math.max(320, items.length * 40)}vh` } : undefined}
        >
          <div
            className={`relative flex w-full flex-col justify-between overflow-hidden pt-14 pb-12 md:py-16 ${
              isDesktop ? 'sticky top-0 h-screen' : 'min-h-[100lvh]'
            }`}
            style={{
              backgroundColor: '#1D130E',
              backgroundImage:
                'radial-gradient(ellipse 74% 54% at 50% 48%, rgba(84, 54, 37, 0.46) 0%, rgba(46, 29, 20, 0.18) 54%, rgba(29, 19, 14, 0) 100%), linear-gradient(180deg, rgba(29, 19, 14, 0) 70%, rgba(15, 9, 6, 0.5) 100%)',
            }}
          >
            {/* Ultra-fine cocoa-butter velvet matte texture (fades in smoothly from top with zero seam) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-soft-light"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='v'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23v)'/%3E%3C/svg%3E\")",
                WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, black 16%, black 100%)',
                maskImage: 'linear-gradient(180deg, transparent 0%, black 16%, black 100%)',
              }}
            />

            {/* Top Header: Left-Aligned "WHAT I DO" (exact same X-axis as "ABOUT ME") + Centered Tick-Mark Ruler */}
            <div className="relative z-10 flex w-full flex-col">
              <div className="mx-auto mb-14 w-full max-w-[1260px] px-6 md:mb-6 md:px-16">
                <p className="font-display text-[11px] font-semibold tracking-[0.32em] uppercase text-[#E5B974]/90">
                  {t.sectionTitle}
                </p>
              </div>
              <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center px-6">
                <div className="flex items-center gap-[7px] sm:gap-[10px] md:gap-[12px]">
                {items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (!isDesktop) {
                        const targetPx = idx * stepPx;
                        if (Math.abs(mobileCurrentRef.current - targetPx) < stepPx * 0.45) {
                          openFromStrip(idx);
                        } else {
                          mobileTargetRef.current = targetPx;
                        }
                      } else {
                        openFromStrip(idx);
                      }
                    }}
                    onMouseEnter={() => isDesktop && setHoveredIdx(idx)}
                    onMouseLeave={() => isDesktop && setHoveredIdx(null)}
                    aria-label={item.title}
                    className="group flex h-6 cursor-pointer items-center px-0.5"
                  >
                    <span
                      ref={(el) => {
                        tickRefs.current[idx] = el;
                      }}
                      className="block w-[1.5px] transition-[height,background-color] duration-200"
                      style={{
                        height: idx === 0 ? '20px' : '12px',
                        backgroundColor: idx === 0 ? '#E5B974' : 'rgba(241, 230, 212, 0.28)',
                      }}
                    />
                  </button>
                ))}
                </div>
              </div>
            </div>

            {/* Center Stage — Unified Pure-GPU 120fps Aristide Benoist Track (Desktop + Mobile) */}
            <div
              ref={mobileStageRef}
              data-lenis-prevent-horizontal
              className="relative z-10 my-auto flex w-full items-center overflow-hidden py-10 md:py-12 touch-pan-y select-none"
              style={{ perspective: isDesktop ? '1150px' : '1050px' }}
            >
              <div
                ref={trackRef}
                style={{
                  paddingLeft: `calc(50vw - ${sliceWidth / 2}px)`,
                  paddingRight: `calc(50vw - ${sliceWidth / 2}px)`,
                  gap: `${sliceGap}px`,
                }}
                className="flex items-center will-change-transform"
              >
                {items.map((item, idx) => {
                  const isHovered = isDesktop && hoveredIdx === idx;
                  const isSelected = selectedIdx === idx;
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        sliceRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => {
                        if (!isDesktop && performance.now() - lastDragEndRef.current < 180) {
                          return;
                        }
                        openFromStrip(idx);
                      }}
                      onMouseEnter={() => isDesktop && setHoveredIdx(idx)}
                      onMouseLeave={() => isDesktop && setHoveredIdx(null)}
                      aria-label={`Open ${item.title}`}
                      style={{
                        width: `${sliceWidth}px`,
                        transformStyle: 'preserve-3d',
                      }}
                      className="group relative h-[38svh] min-h-[220px] max-h-[320px] shrink-0 cursor-pointer overflow-hidden bg-[#2C1E16] ring-1 ring-[#F1E6D4]/10 will-change-transform focus:outline-none lg:h-[36vh] lg:min-h-[230px] lg:max-h-[340px]"
                    >
                      {!isSelected && (
                        <motion.div
                          layoutId={isDesktop && !isSwitchingSlide ? `archive-photo-${item.id}` : undefined}
                          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full w-full overflow-hidden"
                        >
                          {item.image ? (
                            <img
                              ref={(el) => {
                                imgRefs.current[idx] = el;
                              }}
                              src={item.image}
                              alt={item.title}
                              loading="eager"
                              draggable={false}
                              className={`h-full w-full object-cover will-change-transform ${
                                isDesktop
                                  ? `transition-[filter] duration-400 ease-out ${
                                      isHovered
                                        ? 'grayscale-0 contrast-[1.03] brightness-[1.02]'
                                        : 'grayscale contrast-[1.06] brightness-[0.95]'
                                    }`
                                  : ''
                              }`}
                            />
                          ) : item.video ? (
                            <video
                              ref={(el) => {
                                imgRefs.current[idx] = el;
                              }}
                              src={`${item.video}#t=${item.videoPosterTime ?? 0.5}`}
                              muted
                              playsInline
                              preload="metadata"
                              className={`h-full w-full object-cover will-change-transform ${
                                isDesktop
                                  ? `transition-[filter] duration-400 ease-out ${
                                      isHovered
                                        ? 'grayscale-0 contrast-[1.03] brightness-[1.02]'
                                        : 'grayscale contrast-[1.06] brightness-[0.95]'
                                    }`
                                  : ''
                              }`}
                            />
                          ) : null}
                          {item.video && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-3 left-1/2 z-10 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-[#E5B974]/55 bg-[#160E0A]/65 text-[#F1E6D4] backdrop-blur-[2px]"
                            >
                              <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
                            </span>
                          )}
                        </motion.div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minimal Bottom Strip — Champagne Gold & Warm Cream */}
            <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 pb-8 md:px-14 md:pb-2">
              <span className="font-display text-[10px] font-semibold tracking-[0.26em] uppercase text-[#D8C7B0]/85 xl:pl-12">
                {isDesktop ? t.eyebrow : t.swipeHint}
              </span>
              <span className="font-display text-[10px] font-semibold tracking-[0.26em] uppercase text-[#F1E6D4]/62 xl:pr-12">
                <span ref={counterNumRef} className="text-[#E5B974]">
                  01
                </span>{' '}
                / {String(items.length).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>

        {/* ================================================================
            EXACT ARISTIDE BENOIST VIEW 2 — FULLSCREEN MORPHED VIEW ON CLICK
            - ZERO "CLOSE" buttons: scroll UP (desktop) or drag UP (mobile) morphs back!
            - Bespoke per-house background & accent palette (exact Aristide Benoist style)
            - Centered metadata ABOVE photo & centered description BELOW photo (Desktop + Mobile)
           ================================================================ */}
        <AnimatePresence
          onExitComplete={() => {
            isClosingRef.current = false;
            closeProgress.set(0);
            swipeX.set(0);
            setIsSwitchingSlide(false);
          }}
        >
          {activeItem && selectedIdx !== null && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={activeItem.title}
              data-cursor="native"
              data-lenis-prevent
              initial={{ opacity: isDesktop ? 0 : 1 }}
              animate={{ opacity: 1 }}
              exit={{
                opacity: 0,
                transition: { duration: isDesktop ? 0.34 : 0.06, ease: [0.22, 1, 0.36, 1] },
              }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={closeModal}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              style={{ color: activeTheme.ink }}
              className="fixed inset-0 z-[90] flex h-[100dvh] flex-col justify-between overflow-hidden touch-none"
            >
              {/* Independent Colored Backdrop Curtain — dissolves smoothly on swipe-up to reveal the chocolate filmstrip underneath */}
              <motion.div
                aria-hidden="true"
                style={{
                  opacity: isDesktop ? 1 : backdropOpacity,
                  backgroundColor: activeTheme.bg,
                }}
                className="pointer-events-none absolute inset-0 transition-colors duration-500 ease-out"
              />

              <div className="relative z-10 flex h-full w-full flex-col justify-between">
                {/* Minimal Top Bar: Brand + Category Label · Aristide Tick Ruler "01 [ □ ] 12" */}
                <motion.div
                  onClick={(e) => e.stopPropagation()}
                  style={isDesktop ? undefined : { opacity: chromeOpacity, y: chromeUpY }}
                  className="relative z-20 grid grid-cols-3 items-start px-5 pt-5 md:px-10 md:pt-8"
                >
                  <div className="justify-self-start flex flex-col items-start">
                    <button
                      type="button"
                      onClick={closeModal}
                      style={{ color: activeTheme.accent }}
                      className="cursor-pointer text-left font-display text-[11px] font-semibold tracking-[0.22em] uppercase transition-colors duration-500 hover:opacity-75"
                    >
                      ORIOL BABOT
                    </button>
                    <span
                      style={{ color: activeTheme.ink }}
                      className="mt-0.5 font-display text-[8.5px] font-medium tracking-[0.2em] uppercase opacity-60 transition-colors duration-500 md:text-[9px]"
                    >
                      {t.categoryLabels[activeItem.category]}
                    </span>
                    <span
                      style={{ color: activeTheme.accent }}
                      className="mt-1 font-display text-[8.5px] font-semibold tracking-[0.26em] uppercase opacity-85 transition-colors duration-500 md:text-[9px]"
                    >
                      {t.sectionTitle}
                    </span>
                  </div>

                  <div className="flex items-center justify-center gap-[6px] pt-0.5 md:gap-[8px]">
                    {items.map((it, idx) => {
                      if (idx === selectedIdx) {
                        return (
                          <button
                            key={it.id}
                            type="button"
                            onClick={closeModal}
                            aria-label={t.closeLabel}
                            style={{ color: activeTheme.accent }}
                            className="mx-1.5 flex cursor-pointer items-center gap-1.5 font-display text-[11px] font-semibold tracking-[0.16em] transition-colors duration-500 md:mx-2 md:gap-2"
                          >
                            <span>{formatNum(selectedIdx)}</span>
                            <span
                              style={{ borderColor: activeTheme.accent }}
                              className="inline-block h-3 w-5 border opacity-85 transition-colors duration-500 md:h-3.5 md:w-6"
                            />
                            <span>{String(items.length).padStart(2, '0')}</span>
                          </button>
                        );
                      }
                      return (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => switchToSlide(idx)}
                          aria-label={it.title}
                          className="hidden h-5 cursor-pointer items-center px-0.5 md:flex"
                        >
                          <span
                            style={{ backgroundColor: activeTheme.muted }}
                            className="block h-3 w-[1.5px] transition-all hover:h-4"
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div />
                </motion.div>

                {/* CENTERED METADATA ABOVE THE PHOTO (Unified Desktop & Mobile Layout!) */}
                <motion.div
                  onClick={(e) => e.stopPropagation()}
                  style={isDesktop ? undefined : { opacity: chromeOpacity, y: chromeUpY }}
                  className="relative z-20 mx-auto w-full max-w-[920px] px-5 pt-4 md:max-w-[1220px] md:px-10 md:pt-4"
                >
                  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-center font-display text-[10px] tracking-[0.16em] uppercase md:gap-x-8 md:gap-y-1.5 md:text-[10.5px]">
                    <div className="inline-flex items-baseline gap-2 md:gap-2.5">
                      <span
                        style={{ color: activeTheme.accent }}
                        className="opacity-75 transition-colors duration-500"
                      >
                        + {activeMetaLabels.completed}
                      </span>
                      <span className="opacity-95">{activeItem.year}</span>
                    </div>
                    <div className="inline-flex items-baseline gap-2 md:gap-2.5">
                      <span
                        style={{ color: activeTheme.accent }}
                        className="opacity-75 transition-colors duration-500"
                      >
                        + {activeMetaLabels.type}
                      </span>
                      <span className="opacity-95">{activeItem.kind}</span>
                    </div>
                    <div className="inline-flex items-baseline gap-2 md:gap-2.5">
                      <span
                        style={{ color: activeTheme.accent }}
                        className="opacity-75 transition-colors duration-500"
                      >
                        + {activeMetaLabels.role}
                      </span>
                      <span className="opacity-95">{activeItem.role}</span>
                    </div>
                    <div className="inline-flex items-baseline gap-2 md:gap-2.5">
                      <span
                        style={{ color: activeTheme.accent }}
                        className="opacity-75 transition-colors duration-500"
                      >
                        + {activeMetaLabels.house}
                      </span>
                      <span className="opacity-95">{activeItem.venue}</span>
                    </div>
                  </div>
                </motion.div>

                {/* CENTER STAGE: Morphed Photo + Giant Spaced Condensed Title + Prev/Next Peeks */}
                <div className="relative flex flex-1 items-center justify-center px-3 md:px-0">
                  {prevItem && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        switchToSlide((selectedIdx - 1 + items.length) % items.length);
                      }}
                      aria-label={`Previous: ${prevItem.title}`}
                      className="group absolute top-1/2 left-0 hidden h-[46vh] w-[10vw] -translate-y-1/2 cursor-pointer overflow-hidden opacity-45 transition-all duration-500 hover:w-[12vw] hover:opacity-80 lg:block"
                    >
                      {prevItem.image ? (
                        <img
                          src={prevItem.image}
                          alt={prevItem.title}
                          className="h-full w-full object-cover grayscale"
                        />
                      ) : prevItem.video ? (
                        <video
                          src={`${prevItem.video}#t=${prevItem.videoPosterTime ?? 0.5}`}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover grayscale"
                        />
                      ) : null}
                    </button>
                  )}

                  {nextItem && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        switchToSlide((selectedIdx + 1) % items.length);
                      }}
                      aria-label={`Next: ${nextItem.title}`}
                      className="group absolute top-1/2 right-0 hidden h-[46vh] w-[10vw] -translate-y-1/2 cursor-pointer overflow-hidden opacity-45 transition-all duration-500 hover:w-[12vw] hover:opacity-80 lg:block"
                    >
                      {nextItem.image ? (
                        <img
                          src={nextItem.image}
                          alt={nextItem.title}
                          className="h-full w-full object-cover grayscale"
                        />
                      ) : nextItem.video ? (
                        <video
                          src={`${nextItem.video}#t=${nextItem.videoPosterTime ?? 0.5}`}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover grayscale"
                        />
                      ) : null}
                    </button>
                  )}

                  {isVideoEntry ? (
                    /* ============================================================
                       VIDEO MEMORY CINEMA STAGE (9:16 Vertical Reel)
                       - Desktop: Flanking champagne-gold Aristide poster typography LEFT & RIGHT of reel (zero overlap!)
                       - Mobile: Compact single-line headline cleanly ABOVE the 9:16 reel (zero overlap!)
                       - Custom minimalist hairline progress bar + play/pause + sound toggle
                       ============================================================ */
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="relative flex w-full flex-col items-center justify-center lg:flex-row lg:gap-12 lg:px-24 xl:gap-16"
                    >
                      {/* Mobile/Tablet crisp title cleanly ABOVE video */}
                      <motion.div
                        key={`${activeItem.id}-mobile-title`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.38, delay: 0.1 }}
                        className="mb-2.5 w-full px-3 text-center select-none lg:hidden"
                      >
                        <motion.h2
                          style={{
                            color: activeTheme.accent,
                            opacity: isDesktop ? 1 : chromeOpacity,
                            y: isDesktop ? 0 : chromeUpY,
                          }}
                          className="font-condensed text-[clamp(2.4rem,10.5vw,4.2rem)] font-extrabold leading-[0.88] tracking-[0.14em] uppercase"
                        >
                          {activeItem.titleLines[0]} {activeItem.titleLines[1]}
                        </motion.h2>
                      </motion.div>

                      {/* Desktop Left Flanking Word */}
                      <motion.div
                        key={`${activeItem.id}-left`}
                        initial={{ opacity: 0, x: -18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.45, delay: 0.14 }}
                        className="pointer-events-none hidden flex-1 justify-end text-right select-none lg:flex"
                      >
                        <h2
                          style={{ color: activeTheme.accent }}
                          className="font-condensed text-[clamp(4.2rem,6.8vw,8.2rem)] font-extrabold leading-[0.84] tracking-[0.14em] uppercase"
                        >
                          {activeItem.titleLines[0]}
                        </h2>
                      </motion.div>

                      {/* Pure Frameless Vertical 9:16 Video Rectangle */}
                      <motion.div
                        style={
                          isDesktop
                            ? undefined
                            : {
                                clipPath: mediaClipPath,
                                scale: mediaScale,
                                y: mediaY,
                                x: mediaX,
                              }
                        }
                        className="mx-auto flex w-full shrink-0 items-center justify-center will-change-transform lg:w-auto"
                      >
                        <motion.div
                          ref={modalMediaRef}
                          key={`video-${activeItem.id}`}
                          layoutId={isDesktop && !isSwitchingSlide ? `archive-photo-${activeItem.id}` : undefined}
                          initial={isSwitchingSlide ? { opacity: 0, scale: 0.96 } : false}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: isSwitchingSlide ? 0.34 : 0.52, ease: [0.22, 1, 0.36, 1] }}
                          onClick={handleVideoTap}
                          className="relative mx-auto aspect-[9/16] w-[min(74vw,calc(52dvh*9/16))] shrink-0 overflow-hidden bg-black shadow-[0_32px_100px_rgba(0,0,0,0.65)] sm:w-[min(64vw,calc(55dvh*9/16))] md:w-[calc(58vh*9/16)] lg:h-[62vh] lg:w-[calc(62vh*9/16)]"
                        >
                        <video
                          ref={videoRef}
                          src={activeVideoSrc}
                          poster={activeItem.image || undefined}
                          playsInline
                          loop
                          preload="auto"
                          className="h-full w-full object-cover"
                        />

                        {/* Mobile Fullscreen Expand Button (tailored for 9:16 vertical social reels!) */}
                        <motion.button
                          type="button"
                          onClick={handleVideoFullscreen}
                          onTouchStart={(e) => e.stopPropagation()}
                          aria-label="Fullscreen video"
                          style={{
                            opacity: isDesktop ? 0 : chromeOpacity,
                            borderColor: `${activeTheme.accent}66`,
                            color: activeTheme.accent,
                          }}
                          className="absolute right-2.5 bottom-2.5 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border bg-black/60 backdrop-blur-md transition-transform active:scale-95 lg:hidden"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </motion.button>

                        {/* Optional Back-to-Photo Pill ONLY when viewing a creation's revealVideo */}
                        {!activeItem.video && showRevealVideo && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowRevealVideo(false);
                            }}
                            style={{
                              borderColor: `${activeTheme.accent}66`,
                              color: activeTheme.accent,
                            }}
                            className="absolute top-3 right-3 z-20 cursor-pointer rounded-full border bg-black/55 px-3 py-1 font-display text-[9px] font-semibold tracking-[0.2em] uppercase backdrop-blur-md transition-opacity hover:opacity-85"
                          >
                            ← {t.backToPhotoLabel}
                          </button>
                        )}
                        </motion.div>
                      </motion.div>

                      {/* Desktop Right Flanking Word */}
                      <motion.div
                        key={`${activeItem.id}-right`}
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.45, delay: 0.14 }}
                        className="pointer-events-none hidden flex-1 justify-start text-left select-none lg:flex"
                      >
                        <h2
                          style={{ color: activeTheme.accent }}
                          className="font-condensed text-[clamp(4.2rem,6.8vw,8.2rem)] font-extrabold leading-[0.84] tracking-[0.14em] uppercase"
                        >
                          {activeItem.titleLines[1]}
                        </h2>
                      </motion.div>
                    </div>
                  ) : (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`relative flex w-full items-center justify-center md:max-w-[82vw] lg:max-w-[78vw] ${
                        isSplitPhotoHeadline ? 'my-10 md:my-8' : 'mt-8 md:mt-16'
                      }`}
                    >
                      <motion.div
                        style={
                          isDesktop
                            ? undefined
                            : {
                                clipPath: mediaClipPath,
                                scale: mediaScale,
                                y: mediaY,
                                x: mediaX,
                              }
                        }
                        className="flex w-full items-center justify-center will-change-transform md:w-auto"
                      >
                        <motion.div
                          ref={modalMediaRef}
                          key={`photo-${activeItem.id}`}
                          layoutId={isDesktop && !isSwitchingSlide ? `archive-photo-${activeItem.id}` : undefined}
                          initial={isSwitchingSlide ? { opacity: 0, scale: 0.96 } : false}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: isSwitchingSlide ? 0.34 : 0.52, ease: [0.22, 1, 0.36, 1] }}
                          className={`relative w-full overflow-hidden bg-[#1A1613] md:h-auto md:aspect-[16/10] ${
                            isSplitPhotoHeadline
                              ? 'h-[35dvh] sm:h-[39dvh] md:w-[min(700px,65vh)]'
                              : 'h-[42dvh] sm:h-[46dvh] md:w-[min(740px,74vh)]'
                          } ${
                            activeTheme.isLight
                              ? 'shadow-[0_24px_70px_rgba(20,16,14,0.16)]'
                              : 'shadow-[0_30px_90px_rgba(0,0,0,0.45)]'
                          }`}
                        >
                          <img
                            src={activeItem.image}
                            alt={activeItem.title}
                            className="h-full w-full object-cover"
                          />
                          <div
                            aria-hidden="true"
                            style={{ backgroundColor: activeTheme.scrim }}
                            className="pointer-events-none absolute inset-0 transition-colors duration-500"
                          />
                        </motion.div>
                      </motion.div>

                      {/* TOP-EDGE CONDENSED HEADLINE */}
                      <motion.div
                        key={`title-top-${activeItem.id}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.36, delay: 0.08 }}
                        className={`pointer-events-none absolute inset-x-0 top-0 z-20 px-1 text-center select-none md:px-2 ${
                          isSplitPhotoHeadline
                            ? '-translate-y-[66%] md:-translate-y-[52%]'
                            : '-translate-y-[66%] md:-translate-y-[46%]'
                        }`}
                      >
                        <motion.h2
                          aria-label={activeItem.titleLines[0]}
                          style={{
                            color: activeTheme.accent,
                            opacity: isDesktop ? 1 : chromeOpacity,
                            y: isDesktop ? 0 : chromeUpY,
                          }}
                          className={`font-condensed w-full font-extrabold leading-[0.82] uppercase transition-colors duration-500 ${
                            isSplitPhotoHeadline
                              ? 'text-[clamp(4.2rem,19vw,7.8rem)] md:text-[clamp(4.8rem,10.2vw,9.6rem)]'
                              : topHeadline.length > 13
                                ? 'text-[clamp(2.5rem,9.5vw,6.8rem)] md:text-[clamp(3.6rem,7.2vw,7.4rem)]'
                                : 'text-[clamp(3.9rem,16.5vw,9.5rem)] md:text-[clamp(4.2rem,9.2vw,8.8rem)]'
                          } ${
                            activeTheme.isLight
                              ? 'drop-shadow-[0_3px_14px_rgba(255,255,255,0.2)]'
                              : 'drop-shadow-[0_6px_24px_rgba(12,8,6,0.4)]'
                          }`}
                        >
                          <span className="flex w-full justify-between px-1 sm:px-4">
                            {renderSpacedLine(topHeadline)}
                          </span>
                        </motion.h2>
                      </motion.div>

                      {/* BOTTOM-EDGE CONDENSED HEADLINE (for true 2-word titles only) */}
                      {isSplitPhotoHeadline && bottomHeadline && (
                        <motion.div
                          key={`title-bottom-${activeItem.id}`}
                          aria-hidden="true"
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.36, delay: 0.08 }}
                          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 translate-y-[66%] px-1 text-center select-none md:translate-y-[52%] md:px-2"
                        >
                          <motion.div
                            style={{
                              color: activeTheme.accent,
                              opacity: isDesktop ? 1 : chromeOpacity,
                              y: isDesktop ? 0 : chromeDownY,
                            }}
                            className={`font-condensed w-full font-extrabold leading-[0.82] uppercase transition-colors duration-500 ${
                              bottomHeadline.length > 12
                                ? 'text-[clamp(2.4rem,9.6vw,6.2rem)] md:text-[clamp(3.6rem,7.2vw,7.4rem)]'
                                : 'text-[clamp(4.2rem,19vw,7.8rem)] md:text-[clamp(4.8rem,10.2vw,9.6rem)]'
                            } ${
                              activeTheme.isLight
                                ? 'drop-shadow-[0_3px_14px_rgba(255,255,255,0.2)]'
                                : 'drop-shadow-[0_6px_24px_rgba(12,8,6,0.4)]'
                            }`}
                          >
                            <span className="flex w-full justify-between px-1 sm:px-4">
                              {renderSpacedLine(bottomHeadline)}
                            </span>
                          </motion.div>
                        </motion.div>
                      )}
                    </div>
                  )}
                </div>

                {/* CENTERED DESCRIPTION BELOW THE PHOTO + Subtle Gesture Cue */}
                <motion.div
                  onClick={(e) => e.stopPropagation()}
                  style={isDesktop ? undefined : { opacity: chromeOpacity, y: chromeDownY }}
                  className="relative z-20 mx-auto flex w-full max-w-[760px] flex-col items-center gap-3.5 px-6 pb-6 text-center md:gap-4 md:px-10 md:pb-8"
                >
                  {!isVideoEntry && activeItem.revealVideo && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowRevealVideo(true);
                      }}
                      style={{
                        borderColor: `${activeTheme.accent}80`,
                        color: activeTheme.accent,
                      }}
                      className="flex cursor-pointer items-center gap-2 rounded-full border bg-[#120B0D]/55 px-3.5 py-1.5 font-display text-[9.5px] font-semibold tracking-[0.2em] uppercase backdrop-blur-md transition-all duration-300 hover:scale-[1.03] hover:bg-[#120B0D]/80"
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      <span>{t.watchVideoLabel}</span>
                    </button>
                  )}

                  <p className="font-display text-[11px] leading-relaxed tracking-[0.15em] uppercase opacity-86 md:text-xs md:tracking-[0.18em]">
                    {activeItem.description}
                  </p>

                  {activeItem.id === 'turrons-2026-ob2' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (videoRef.current && !videoRef.current.paused) {
                          videoRef.current.pause();
                        }
                        setShowTurronsSpecial(true);
                      }}
                      onTouchStart={(e) => e.stopPropagation()}
                      style={{
                        borderColor: `${activeTheme.accent}99`,
                        color: activeTheme.accent,
                      }}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border bg-[#1B110C]/80 px-4 py-1.5 font-display text-[9.5px] font-semibold tracking-[0.22em] uppercase backdrop-blur-md transition-all duration-300 hover:scale-[1.03] hover:bg-[#D4975A]/18"
                    >
                      <span>
                        {lang === 'cat'
                          ? 'DESCOBRIR LA COL·LECCIÓ 2026'
                          : lang === 'es'
                            ? 'DESCUBRIR LA COLECCIÓN 2026'
                            : lang === 'fr'
                              ? 'DÉCOUVRIR LA COLLECTION 2026'
                              : 'EXPLORE 2026 COLLECTION'}
                      </span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  )}

                  {activeItem.externalUrl && (
                    <a
                      href={activeItem.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      style={{
                        borderColor: `${activeTheme.accent}88`,
                        color: activeTheme.accent,
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 font-display text-[9.5px] font-semibold tracking-[0.2em] uppercase transition-all duration-300 hover:scale-[1.03] ${
                        activeTheme.isLight
                          ? 'bg-white/60 hover:bg-white/90'
                          : 'bg-[#120B0D]/55 hover:bg-[#120B0D]/80'
                      }`}
                    >
                      <span>{activeItem.externalLabel ?? 'READ ARTICLE'}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}

                  <div
                    style={{ color: activeTheme.accent }}
                    className="inline-flex items-center gap-1.5 font-display text-[10px] font-semibold tracking-[0.26em] uppercase opacity-75 transition-colors duration-500"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>{t.swipeUpClose}</span>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Edge-to-Edge Fullscreen Video Fallback (for mobile webviews where native Fullscreen API is unavailable) */}
        <AnimatePresence>
          {isMobileVideoFullscreen && activeVideoSrc && (
            <motion.div
              key="mobile-fs-fallback"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              onClick={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className="fixed inset-0 z-[120] flex items-center justify-center bg-black lg:hidden"
            >
              <video
                src={activeVideoSrc}
                autoPlay
                playsInline
                loop
                controls
                className="h-full w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setIsMobileVideoFullscreen(false)}
                aria-label="Exit fullscreen video"
                className="absolute top-5 right-5 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur-md"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <Turrons2026Showcase
          open={showTurronsSpecial}
          lang={lang}
          onClose={() => setShowTurronsSpecial(false)}
        />
      </section>
    </LayoutGroup>
  );
}
