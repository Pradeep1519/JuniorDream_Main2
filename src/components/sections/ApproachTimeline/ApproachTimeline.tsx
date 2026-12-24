import { useEffect, useRef, useState } from "react";
import { BookOpen, Compass, Lightbulb, TrendingUp, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface ApproachStep {
  title: string;
  description: string;
  icon: LucideIcon;
}

const steps: ApproachStep[] = [
  { title: "Understand", description: "We begin with where your child is: their class, strengths, questions and curiosities.", icon: Compass },
  { title: "Build foundations", description: "Strong school concepts and fundamentals give every next step something solid to stand on.", icon: BookOpen },
  { title: "Explore", description: "Familiar subjects open up into age-appropriate technology and engineering ideas.", icon: Lightbulb },
  { title: "Practice", description: "Hands-on exercises, coding tasks and projects turn ideas into real skill.", icon: Wrench },
  { title: "Reflect and grow", description: "Regular check-ins show what has clicked and what needs another look.", icon: TrendingUp },
];

const serif = { fontFamily: "'Playfair Display', Georgia, serif" } as const;
const sans = { fontFamily: "'Inter', Helvetica, Arial, sans-serif" } as const;

/** Delay between each step's entrance, in ms. */
const STAGGER_MS = 140;

/**
 * Five-step learning journey: a vertical timeline on mobile/tablet, horizontal on desktop.
 * Steps fade in one after another and the connecting line draws itself when the section scrolls into view.
 */
export function ApproachTimeline() {
  const listRef = useRef<HTMLOListElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRevealed(true);
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <ol ref={listRef} className="mt-12 grid gap-y-10 lg:grid-cols-5 lg:gap-x-8 lg:gap-y-0">
      {steps.map((step, i) => {
        const Icon = step.icon;
        const isLast = i === steps.length - 1;
        const delay = i * STAGGER_MS;

        return (
          <li
            key={step.title}
            className="group relative flex gap-5 transition-all duration-700 ease-out motion-reduce:transition-none lg:block"
            style={{
              opacity: revealed ? 1 : 0,
              transform: revealed ? "translateY(0)" : "translateY(16px)",
              transitionDelay: `${delay}ms`,
            }}
          >
            {/* Connector to the next step: runs down on mobile/tablet, across on desktop */}
            {!isLast && (
              <>
                <span aria-hidden="true" className="absolute left-[22px] top-[44px] -bottom-10 w-px bg-black/10 lg:hidden">
                  <span
                    className="block h-full w-full origin-top bg-black/45 transition-transform duration-500 ease-out motion-reduce:transition-none"
                    style={{ transform: revealed ? "scaleY(1)" : "scaleY(0)", transitionDelay: `${delay + 300}ms` }}
                  />
                </span>
                <span
                  aria-hidden="true"
                  className="absolute left-[44px] top-[22px] hidden h-px bg-black/10 lg:block"
                  style={{ width: "calc(100% + 2rem - 44px)" }}
                >
                  <span
                    className="block h-full w-full origin-left bg-black/45 transition-transform duration-500 ease-out motion-reduce:transition-none"
                    style={{ transform: revealed ? "scaleX(1)" : "scaleX(0)", transitionDelay: `${delay + 300}ms` }}
                  />
                </span>
              </>
            )}

            {/* Icon badge */}
            <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/20 bg-white text-black/70 transition-all duration-300 ease-in group-hover:scale-110 group-hover:border-black group-hover:bg-black group-hover:text-white">
              <Icon size={18} aria-hidden="true" />
            </span>

            <div className="lg:mt-6">
              <span
                className="block text-4xl font-light leading-none text-black/15 transition-colors duration-300 ease-in group-hover:text-black"
                style={serif}
                aria-hidden="true"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-lg font-medium text-black transition-transform duration-300 ease-in group-hover:translate-x-1">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-black/60 transition-colors duration-300 ease-in group-hover:text-black/80" style={sans}>
                {step.description}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
