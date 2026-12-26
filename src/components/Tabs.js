// The lists of a page, side by side. On a phone they scroll, and the edge fades when more are hidden.
import React, { useCallback, useEffect, useRef, useState } from 'react';

export default function Tabs({ label, children }) {
  const nav = useRef(null);
  const [hidden, setHidden] = useState('');

  const look = useCallback(() => {
    const { scrollLeft, scrollWidth, clientWidth } = nav.current;
    setHidden(`${scrollLeft > 1 ? ' bk-more-left' : ''}${scrollWidth - clientWidth - scrollLeft > 1 ? ' bk-more-right' : ''}`);
  }, []);

  // The counts arrive after the first display and make the row longer
  useEffect(look);
  useEffect(() => {
    window.addEventListener('resize', look);
    return () => window.removeEventListener('resize', look);
  }, [look]);

  return <nav ref={nav} className={`bk-tabs${hidden}`} aria-label={label} onScroll={look}>{children}</nav>;
}
