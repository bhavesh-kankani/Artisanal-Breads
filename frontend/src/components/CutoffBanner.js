'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import { Clock, Sun, AlertTriangle } from 'lucide-react';

const emptySubscribe = () => () => {};

export default function CutoffBanner() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [timeLeft, setTimeLeft] = useState({
    hours: 0,
    minutes: 0,
    seconds: 0,
    targetDateStr: 'tomorrow',
    isUrgent: false,
  });

  useEffect(() => {
    function calculateTimeUntilCutoff() {
      const now = new Date();
      const cutoff = new Date();
      cutoff.setHours(22, 0, 0, 0); // 10:00 PM cutoff

      let targetDayText = 'tomorrow morning';

      if (now.getTime() > cutoff.getTime()) {
        cutoff.setDate(cutoff.getDate() + 1);
        targetDayText = 'the day after tomorrow';
      }

      const diffMs = cutoff.getTime() - now.getTime();
      const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));

      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      const isUrgent = hours < 2;

      setTimeLeft({
        hours,
        minutes,
        seconds,
        targetDateStr: targetDayText,
        isUrgent,
      });
    }

    const timer = setTimeout(calculateTimeUntilCutoff, 0);
    const interval = setInterval(calculateTimeUntilCutoff, 1000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  if (!mounted) {
    return (
      <div className="bg-amber-700 text-amber-100 px-4 py-2 text-xs font-mono flex items-center justify-center gap-2">
        <Clock className="w-4 h-4 text-amber-200 animate-pulse" />
        <span>Calculating baking schedule for morning drop...</span>
      </div>
    );
  }

  const { hours, minutes, seconds, targetDateStr, isUrgent } = timeLeft;

  return (
    <aside
      className={`px-4 py-2 text-xs font-mono border-b transition-colors duration-300 ${
        isUrgent
          ? 'bg-amber-800 text-amber-50 border-amber-900/40'
          : 'bg-amber-700 text-amber-100 border-amber-800/40'
      }`}
      aria-label="Order Cutoff Countdown"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <div className="flex items-center gap-1.5 font-bold text-amber-200">
          {isUrgent ? (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
          ) : (
            <Clock className="w-3.5 h-3.5 text-amber-200" />
          )}
          <span>Morning Drop Cutoff:</span>
        </div>

        <p className="flex items-center gap-2">
          <span>
            Order within{' '}
            <strong className="text-white font-bold tracking-wider underline decoration-amber-300 underline-offset-4">
              {String(hours).padStart(2, '0')}h {String(minutes).padStart(2, '0')}m {String(seconds).padStart(2, '0')}s
            </strong>{' '}
            for <span className="text-amber-200 font-semibold">{targetDateStr}</span> at 6:30 AM.
          </span>
        </p>

        <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-amber-100 bg-amber-800/60 px-2 py-0.5 rounded-full border border-amber-600/30">
          <Sun className="w-3 h-3 text-amber-300" />
          Baking starts at 3:00 AM sharp
        </span>
      </div>
    </aside>
  );
}