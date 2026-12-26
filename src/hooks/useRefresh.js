import { useEffect } from 'react';

/** Runs now, then regularly while the tab is being looked at, and again when the person comes back to it. */
export default function useRefresh(refresh, every) {
  useEffect(() => {
    const runIfSeen = () => { if (!document.hidden) refresh(); };
    refresh();
    const timer = setInterval(runIfSeen, every);
    document.addEventListener('visibilitychange', runIfSeen);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', runIfSeen);
    };
  }, [refresh, every]);
}
