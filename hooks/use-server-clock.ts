'use client';

import {useEffect, useState} from 'react';

/** Use the last server timestamp for the first render, then a corrected clock. */
export function useServerClock(initialTime: number, offset = 0, interval = 1000) {
  const [now, setNow] = useState(initialTime);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() + offset), interval);
    return () => window.clearInterval(timer);
  }, [offset, interval]);
  return now;
}
