import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Observe OS / browser reduced-motion preference so non-essential motion stops when requested.
 */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduced(Boolean(enabled));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (enabled) => {
      if (active) setReduced(Boolean(enabled));
    });

    let mediaQuery = null;
    let onMediaChange = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      onMediaChange = (e) => {
        if (active) setReduced(e.matches);
      };
      mediaQuery.addEventListener?.('change', onMediaChange);
    }

    return () => {
      active = false;
      sub?.remove?.();
      if (mediaQuery && onMediaChange) {
        mediaQuery.removeEventListener?.('change', onMediaChange);
      }
    };
  }, []);

  return reduced;
}
