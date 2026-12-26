import { useCallback, useEffect, useRef, useState } from 'react';

// Which screen is showing: 0 is home, 1 to 3 are the steps. Each screen is one
// entry in the browser history, so the phone's back button and the back buttons
// in the app do the same thing.
export const useScreen = (furthest) => {
  const [screen, setScreen] = useState(() => {
    const saved = window.history.state?.screen;
    return Number.isInteger(saved) ? Math.max(0, Math.min(saved, furthest)) : 0;
  });
  const limit = useRef(furthest);
  useEffect(() => { limit.current = furthest; }, [furthest]);

  useEffect(() => {
    if (!Number.isInteger(window.history.state?.screen)) window.history.replaceState({ screen: 0 }, '');
    const show = () => {
      const wanted = window.history.state?.screen ?? 0;
      // "Forward" can point at a step the bill is no longer ready for.
      if (wanted > limit.current) window.history.go(limit.current - wanted);
      else setScreen(wanted);
      window.scrollTo(0, 0);
    };
    show();
    window.addEventListener('popstate', show);
    return () => window.removeEventListener('popstate', show);
  }, []);

  const goTo = useCallback((target) => {
    const current = window.history.state?.screen ?? 0;
    if (target < current) {
      window.history.go(target - current);
      return;
    }
    for (let next = current + 1; next <= target; next += 1) window.history.pushState({ screen: next }, '');
    setScreen(target);
    window.scrollTo(0, 0);
  }, []);

  return [screen, goTo];
};
