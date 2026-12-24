import { useEffect, useRef, useState, type KeyboardEvent } from "react";

const areas = ["Concept clarity", "Confidence", "Logical thinking", "Practical application", "Curiosity", "Independent problem solving"] as const;
type Area = (typeof areas)[number];

interface Learner {
  id: string;
  label: string;
  description: string;
  /** Illustrative starting level per area, 0–100. Not student data. */
  levels: Record<Area, number>;
  /** Areas the mentor would focus on first. */
  focus: Area[];
  mentorNote: string;
}

const learners: Learner[] = [
  {
    id: "quick-thinker",
    label: "Quick thinker",
    description: "Grasps concepts fast, but struggles with logic.",
    levels: { "Concept clarity": 85, Confidence: 70, "Logical thinking": 35, "Practical application": 60, Curiosity: 75, "Independent problem solving": 45 },
    focus: ["Logical thinking", "Independent problem solving"],
    mentorNote: "Logic first: short reasoning puzzles before new topics, so speed turns into understanding.",
  },
  {
    id: "strong-scorer",
    label: "Strong scorer",
    description: "Academically strong, but lacks confidence.",
    levels: { "Concept clarity": 80, Confidence: 30, "Logical thinking": 75, "Practical application": 50, Curiosity: 55, "Independent problem solving": 40 },
    focus: ["Confidence", "Independent problem solving"],
    mentorNote: "Confidence first: low-pressure problems and visible wins, so strong marks become self-belief.",
  },
  {
    id: "curious-explorer",
    label: "Curious explorer",
    description: "Full of questions, but finds it hard to stay on track.",
    levels: { "Concept clarity": 50, Confidence: 65, "Logical thinking": 55, "Practical application": 40, Curiosity: 90, "Independent problem solving": 50 },
    focus: ["Concept clarity", "Practical application"],
    mentorNote: "Structure first: turn each question into a small, finished task, so curiosity builds real understanding.",
  },
];

const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

/** Example learner profiles: switching learner reshapes the bars and shows where a mentor would start. */
export function LearnerProfile() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const learner = learners[activeIndex];

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReducedMotion(reduce);
    const el = ref.current;
    if (!el || reduce) {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRevealed(true);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = (activeIndex + (event.key === "ArrowRight" ? 1 : -1) + learners.length) % learners.length;
    setActiveIndex(next);
    tabRefs.current[next]?.focus();
  };

  const transition = (property: string, ms: number, delay = 0) =>
    reducedMotion ? "none" : `${property} ${ms}ms ${EASE} ${delay}ms`;

  return (
    <div ref={ref} className="rounded-[26px] border border-black/10 bg-white p-6 sm:p-8">
      <p className="m-0 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-black/60">Pick a learner</p>

      <div
        role="tablist"
        aria-label="Example learners"
        className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none" }}
      >
        {learners.map((item, i) => {
          const isActive = i === activeIndex;
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[i] = node;
              }}
              type="button"
              role="tab"
              id={`learner-tab-${item.id}`}
              aria-selected={isActive}
              aria-controls="learner-profile-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveIndex(i)}
              onKeyDown={onTabKeyDown}
              className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-medium transition-colors duration-300 ease-in ${
                isActive ? "border-black bg-black text-white" : "border-black/15 bg-white text-black/65 hover:border-black/40 hover:text-black"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div id="learner-profile-panel" role="tabpanel" aria-labelledby={`learner-tab-${learner.id}`}>
        <p className="mt-4 text-sm text-black/60">{learner.description}</p>

        <ul className="mt-6 list-none space-y-4 p-0">
          {areas.map((area, i) => {
            const level = learner.levels[area];
            const isFocus = learner.focus.includes(area);
            return (
              <li key={area}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className={`transition-colors duration-300 ease-in ${isFocus ? "font-medium text-black" : "text-black/65"}`}>{area}</span>
                  <span
                    className="rounded-full bg-black px-2 py-0.5 text-[0.58rem] font-medium uppercase tracking-[0.12em] text-white"
                    style={{ opacity: isFocus ? 1 : 0, transform: isFocus ? "scale(1)" : "scale(0.9)", transition: reducedMotion ? "none" : "opacity 300ms ease-in, transform 300ms ease-in" }}
                    aria-hidden={!isFocus}
                  >
                    Mentor focus
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/[0.06]" aria-hidden="true">
                  <div
                    className={`h-full rounded-full ${isFocus ? "bg-black" : "bg-black/30"}`}
                    style={{
                      width: revealed ? `${level}%` : "0%",
                      transition: reducedMotion ? "none" : `width 600ms ${EASE} ${revealed ? i * 40 : 0}ms, background-color 300ms ease-in`,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-7 border-t border-black/10 pt-5">
          <p className="m-0 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-black/60">Where a mentor starts</p>
          {/* Notes share one grid cell and cross-fade */}
          <div className="mt-2 grid" aria-live="polite">
            {learners.map((item, i) => (
              <p
                key={item.id}
                className="m-0 text-base leading-7 text-black/80 [grid-area:1/1]"
                aria-hidden={i !== activeIndex}
                style={{ opacity: i === activeIndex ? 1 : 0, transition: transition("opacity", 400) }}
              >
                {item.mentorNote}
              </p>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-6 text-xs text-black/45">Illustrative examples, not student data.</p>
    </div>
  );
}
