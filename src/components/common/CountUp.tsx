import { useEffect, useRef, useState } from "react";

interface CountUpProps {
  /** Target number, e.g. 500 */
  end: number;
  /** Text after the number, e.g. "+" or "%" */
  suffix?: string;
  prefix?: string;
  /** Animation length in ms */
  duration?: number;
  /** Delay after entering the viewport, in ms */
  delay?: number;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** Counts from 0 to `end` once, the first time it scrolls into view. */
export function CountUp({ end, suffix = "", prefix = "", duration = 2000, delay = 0 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(end);
      return;
    }

    let frame = 0;
    let timer = 0;

    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min((now - start) / duration, 1);
        setValue(Math.round(easeOutCubic(progress) * end));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        timer = window.setTimeout(run, delay);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [end, duration, delay]);

  const final = `${prefix}${end}${suffix}`;


  return (
    <span ref={ref} className="relative inline-block" aria-label={final}>
      {/* Invisible final value reserves the width so the layout doesn't shift while counting */}
      <span className="invisible" aria-hidden="true">{final}</span>
      <span className="absolute inset-0 text-center" aria-hidden="true">
        {prefix}
        {value}
        {suffix}
      </span>
    </span>
  );
}

interface AnimatedStatProps {
  /** Display value such as "500+", "100%", "15" or "1:1" */
  value?: string;
  duration?: number;
  delay?: number;
}

const STAT_PATTERN = /^(\D*)(\d+)(\D*)$/;

/** Animates a stat string with CountUp when it holds a single whole number; otherwise renders it as-is. */
export function AnimatedStat({ value, duration, delay }: AnimatedStatProps) {
  if (value === undefined) return null;
  const match = STAT_PATTERN.exec(value);
  if (!match) return <>{value}</>;
  const [, prefix, digits, suffix] = match;
  return <CountUp end={Number(digits)} prefix={prefix} suffix={suffix} duration={duration} delay={delay} />;
}
