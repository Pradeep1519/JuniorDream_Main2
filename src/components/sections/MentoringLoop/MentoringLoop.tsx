import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";

/** [number, title, description] */
export type LoopStep = readonly [string, string, string];

interface MentoringLoopProps {
  steps: readonly LoopStep[];
}

const serif = { fontFamily: "'Playfair Display', Georgia, serif" } as const;
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
/** Time each step stays active before the loop moves on, in ms. */
const STEP_MS = 3500;
/** Ring radius as a share of the diagram (viewBox is 0–100). */
const RADIUS = 42;

/**
 * The mentoring loop drawn as a ring: an arc travels from step to step and carries on from the
 * last step back to the first. Steps around the ring can be hovered or clicked; the centre shows
 * the active step. Phones get a vertical list that ends by pointing back to the start.
 */
export function MentoringLoop({ steps }: MentoringLoopProps) {
  const n = steps.length;
  const stepAngle = 360 / n;
  // Cumulative position, so going from the last step to the first keeps turning forward.
  const [position, setPosition] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const ringRef = useRef<HTMLDivElement>(null);

  const active = ((position % n) + n) % n;

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = ringRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !inView || reducedMotion) return;
    const timer = window.setInterval(() => setPosition((p) => p + 1), STEP_MS);
    return () => window.clearInterval(timer);
  }, [paused, inView, reducedMotion]);

  const goTo = (index: number) => {
    let delta = (index - active + n) % n;
    if (delta > n / 2) delta -= n;
    setPosition((p) => p + delta);
  };

  const circumference = 2 * Math.PI * RADIUS;
  const transition = reducedMotion ? "none" : `transform 900ms ${EASE}`;

  return (
    <>
      {/* Desktop: ring */}
      <div className="hidden lg:block">
        <div
          ref={ringRef}
          className="relative mx-auto aspect-square w-full max-w-[520px] xl:max-w-[460px]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {/* Base ring */}
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="0.3" />
          </svg>

          {/* Travelling arc: one step long, rotates so it always ends at the active step */}
          <div className="absolute inset-0" style={{ transform: `rotate(${position * stepAngle}deg)`, transition }} aria-hidden="true">
            <svg viewBox="0 0 100 100" className="h-full w-full">
              <circle
                cx="50"
                cy="50"
                r={RADIUS}
                fill="none"
                stroke="#000"
                strokeWidth="0.6"
                strokeLinecap="round"
                strokeDasharray={`${circumference / n} ${circumference}`}
                transform={`rotate(${-90 - stepAngle} 50 50)`}
              />
            </svg>
          </div>

          {/* Steps around the ring */}
          <ol className="m-0 list-none p-0">
            {steps.map(([number, title], i) => {
              const angle = ((-90 + i * stepAngle) * Math.PI) / 180;
              const x = 50 + RADIUS * Math.cos(angle);
              const y = 50 + RADIUS * Math.sin(angle);
              const isActive = i === active;
              // Labels sit outside the ring: above for top steps, below for the rest, pushed sideways at the sides.
              const cos = Math.cos(angle);
              const sin = Math.sin(angle);
              const labelPosition =
                sin < -0.7 ? "bottom-full mb-3 left-1/2 -translate-x-1/2 text-center"
                : cos > 0.3 ? "left-full ml-3 top-1/2 -translate-y-1/2 text-left"
                : cos < -0.3 ? "right-full mr-3 top-1/2 -translate-y-1/2 text-right"
                : "top-full mt-3 left-1/2 -translate-x-1/2 text-center";
              return (
                <li key={number} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={isActive ? "step" : undefined}
                    aria-label={`Step ${number}: ${title}`}
                    className="group relative block -translate-x-1/2 -translate-y-1/2"
                  >
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-full border text-sm transition-all duration-300 ease-in ${
                        isActive
                          ? "scale-110 border-black bg-black text-white shadow-[0_0_0_6px_rgba(0,0,0,0.06)]"
                          : "border-black/20 bg-white text-black/60 group-hover:border-black group-hover:text-black"
                      }`}
                    >
                      {number}
                    </span>
                    <span
                      className={`absolute w-32 text-sm leading-5 transition-colors duration-300 ease-in ${labelPosition} ${
                        isActive ? "font-medium text-black" : "text-black/55 group-hover:text-black"
                      }`}
                    >
                      {title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Centre: active step */}
          <div className="absolute left-1/2 top-1/2 grid w-[52%] -translate-x-1/2 -translate-y-1/2 text-center" aria-live="polite">
            {steps.map(([number, title, description], i) => {
              const isActive = i === active;
              return (
                <div
                  key={number}
                  className="[grid-area:1/1]"
                  aria-hidden={!isActive}
                  style={{
                    opacity: isActive ? 1 : 0,
                    transform: isActive ? "translateY(0)" : "translateY(10px)",
                    transition: reducedMotion ? "none" : `opacity 450ms ${EASE}, transform 450ms ${EASE}`,
                  }}
                >
                  <div className="text-6xl font-light leading-none text-black/15" style={serif}>{number}</div>
                  <h3 className="mt-4 text-2xl font-medium text-black">{title}</h3>
                  <p className="mx-auto mt-3 max-w-[260px] text-sm leading-6 text-black/60">{description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Controls */}
        <div className="mt-6 flex items-center justify-center gap-4">
          <button type="button" onClick={() => setPosition((p) => p - 1)} aria-label="Previous step" className="flex h-10 w-10 items-center justify-center rounded-full border border-black/20 bg-white transition-colors duration-300 ease-in hover:bg-black hover:text-white">
            <ArrowLeft size={16} />
          </button>
          <span className="min-w-24 text-center text-[0.62rem] font-medium uppercase tracking-[0.16em] text-black/60">
            Step {active + 1} of {n}
          </span>
          <button type="button" onClick={() => setPosition((p) => p + 1)} aria-label="Next step" className="flex h-10 w-10 items-center justify-center rounded-full border border-black/20 bg-white transition-colors duration-300 ease-in hover:bg-black hover:text-white">
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Phones / tablets: vertical list that points back to the start */}
      <ol className="relative m-0 list-none p-0 lg:hidden">
        <span aria-hidden="true" className="absolute bottom-6 left-[23px] top-6 w-px bg-black/15" />
        {steps.map(([number, title, description]) => (
          <li key={number} className="group relative flex gap-5 py-4">
            <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-black/20 bg-white text-sm text-black/60 transition-colors duration-300 ease-in group-hover:border-black group-hover:bg-black group-hover:text-white">
              {number}
            </span>
            <div className="pt-2.5">
              <h3 className="m-0 text-lg font-medium text-black">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-black/60">{description}</p>
            </div>
          </li>
        ))}
        <li className="relative flex items-center gap-5 py-4">
          <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black text-white">
            <RotateCcw size={16} aria-hidden="true" />
          </span>
          <p className="m-0 text-sm text-black/70">Back to {steps[0][0]}, with what the mentor has learned.</p>
        </li>
      </ol>
    </>
  );
}
