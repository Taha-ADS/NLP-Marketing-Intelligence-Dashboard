"use client";

import React, { useEffect, useRef, useState } from "react";

interface AnimatedCounterProps {
  target: number;
  duration?: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
}

export default function AnimatedCounter({
  target,
  duration = 1200,
  decimals = 0,
  suffix = "",
  prefix = "",
}: AnimatedCounterProps) {
  const [current, setCurrent] = useState(0);
  const startTs = useRef<number | null>(null);
  const raf = useRef<number>(0);

  useEffect(() => {
    startTs.current = null;
    const animate = (ts: number) => {
      if (!startTs.current) startTs.current = ts;
      const progress = Math.min((ts - startTs.current) / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(parseFloat((eased * target).toFixed(decimals)));
      if (progress < 1) raf.current = requestAnimationFrame(animate);
    };
    raf.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration, decimals]);

  return (
    <span className="tabular-nums">
      {prefix}{decimals > 0 ? current.toFixed(decimals) : Math.round(current).toLocaleString()}{suffix}
    </span>
  );
}
