"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";

interface AnimationContextValue {
  introReady: boolean;
  bgReady: boolean;
  markBgReady: () => void;
  markIntroReady: () => void;
  setProgrammaticTarget: (targetId: string | null) => void;
  getProgrammaticTarget: () => string | null;
  subscribeTargetClear: (cb: () => void) => () => void;
}

const AnimationContext = createContext<AnimationContextValue | null>(null);

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function AnimationProvider({ children }: { children: React.ReactNode }) {
  const [introReady, setIntroReady] = useState(false);
  const [bgReady, setBgReady] = useState(false);

  const programmaticTargetRef = useRef<string | null>(null);
  const targetClearListenersRef = useRef<Set<() => void>>(new Set());

  // Synchronize before first browser paint if splash screen was already skipped
  useIsomorphicLayoutEffect(() => {
    if (
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("intro-skipped")
    ) {
      setBgReady(true);
      setIntroReady(true);
    }
  }, []);

  const markBgReady = useCallback(() => {
    setBgReady(true);
  }, []);

  const markIntroReady = useCallback(() => {
    setBgReady(true);
    setIntroReady(true);
  }, []);

  const setProgrammaticTarget = useCallback((targetId: string | null) => {
    const prev = programmaticTargetRef.current;
    programmaticTargetRef.current = targetId;
    if (prev !== null && targetId === null) {
      targetClearListenersRef.current.forEach((cb) => cb());
    }
  }, []);

  const getProgrammaticTarget = useCallback(() => {
    return programmaticTargetRef.current;
  }, []);

  const subscribeTargetClear = useCallback((cb: () => void) => {
    targetClearListenersRef.current.add(cb);
    return () => {
      targetClearListenersRef.current.delete(cb);
    };
  }, []);

  const value = useMemo<AnimationContextValue>(
    () => ({
      introReady,
      bgReady,
      markBgReady,
      markIntroReady,
      setProgrammaticTarget,
      getProgrammaticTarget,
      subscribeTargetClear,
    }),
    [
      introReady,
      bgReady,
      markBgReady,
      markIntroReady,
      setProgrammaticTarget,
      getProgrammaticTarget,
      subscribeTargetClear,
    ]
  );

  return (
    <AnimationContext.Provider value={value}>
      {children}
    </AnimationContext.Provider>
  );
}

export function useAnimationContext() {
  const ctx = useContext(AnimationContext);
  if (!ctx) {
    return {
      introReady: true,
      bgReady: true,
      markBgReady: () => {},
      markIntroReady: () => {},
      setProgrammaticTarget: () => {},
      getProgrammaticTarget: () => null,
      subscribeTargetClear: () => () => {},
    };
  }
  return ctx;
}

/**
 * Coordinates section entrance animations with SplashScreen completion,
 * direct URL loads, browser back/forward navigation, and manual scrolling.
 * Prevents intermediate sections from prematurely consuming their entrance
 * animation when smoothly scrolling past them to a distant target section.
 */
export function useSectionEntrance(
  sectionId: string,
  ref: React.RefObject<HTMLElement | null>
) {
  const { introReady, getProgrammaticTarget, subscribeTargetClear } =
    useAnimationContext();
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (!introReady || hasEntered) return;
    const el = ref.current;
    if (!el) return;

    const checkElementInView = () => {
      const target = getProgrammaticTarget();
      if (target !== null && target !== sectionId) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const visibleTop = Math.max(rect.top, 0);
      const visibleBottom = Math.min(rect.bottom, vh);
      const visibleHeight = Math.max(0, visibleBottom - visibleTop);
      return visibleHeight > 40 || (rect.top < vh - 40 && rect.bottom > 40);
    };

    if (checkElementInView()) {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = getProgrammaticTarget();
          // Skip fast pass-through while programmatic scroll is heading elsewhere
          if (target !== null && target !== sectionId) {
            continue;
          }
          setHasEntered(true);
          observer.disconnect();
          break;
        }
      },
      {
        threshold: [0, 0.05, 0.12],
        rootMargin: "-40px 0px -40px 0px",
      }
    );

    observer.observe(el);

    const unsubscribe = subscribeTargetClear(() => {
      if (checkElementInView()) {
        setHasEntered(true);
        observer.disconnect();
      }
    });

    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [introReady, hasEntered, sectionId, ref, getProgrammaticTarget, subscribeTargetClear]);

  return hasEntered;
}
