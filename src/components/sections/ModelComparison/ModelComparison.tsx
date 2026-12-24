import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";

interface ComparisonRow {
  traditional: string;
  traditionalNote: string;
  juniorDream: string;
  juniorDreamNote: string;
}

const rows: ComparisonRow[] = [
  {
    traditional: "School syllabus",
    traditionalNote: "Same pace and content for every learner.",
    juniorDream: "What the student needs",
    juniorDreamNote: "We start with the learner's level, questions and goals.",
  },
  {
    traditional: "Teacher teaches",
    traditionalNote: "One-way explanation.",
    juniorDream: "Mentor guides with real-world context",
    juniorDreamNote: "Concepts are linked to how engineers actually work.",
  },
  {
    traditional: "Student memorises",
    traditionalNote: "Recall over reasoning.",
    juniorDream: "Student asks better questions",
    juniorDreamNote: "Understanding grows through curiosity, not repetition.",
  },
  {
    traditional: "Exam",
    traditionalNote: "Learning ends at the test.",
    juniorDream: "Engineering thinking",
    juniorDreamNote: "Independent problem solving that lasts beyond the test.",
  },
];

/** Delay between each row's entrance, in ms. */
const STAGGER_MS = 160;
const pad = (n: number) => String(n).padStart(2, "0");

interface ModelComparisonProps {
  /** Mentor fields shown under the Junior Dream column. */
  specializations: string[];
}

/** Row-by-row comparison: each traditional step faces its Junior Dream counterpart. */
export function ModelComparison({ specializations }: ModelComparisonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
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
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="mt-16 overflow-hidden rounded-[26px] border border-black/10">
      {/* Column headers */}
      <div className="grid md:grid-cols-2">
        <div className="bg-white px-6 pb-4 pt-7 sm:px-8">
          <p className="m-0 text-[0.66rem] font-medium uppercase tracking-[0.2em] text-black/60">Traditional model</p>
          <p className="mt-2 text-sm text-black/45">One path, the same for everyone.</p>
        </div>
        <div className="hidden bg-black px-6 pb-4 pt-7 sm:px-8 md:block md:pl-14">
          <p className="m-0 text-[0.66rem] font-medium uppercase tracking-[0.2em] text-white/70">Junior Dream model</p>
          <p className="mt-2 text-sm text-white/55">Shaped around each learner.</p>
        </div>
      </div>

      <ol className="m-0 list-none p-0">
        {rows.map((row, i) => {
          const isLast = i === rows.length - 1;
          const delay = i * STAGGER_MS;
          return (
            <li key={row.traditional} className="group grid md:grid-cols-2">
              {/* Traditional side: muted, fixed one-way line */}
              <div
                className="relative flex gap-5 bg-white px-6 py-6 transition-opacity duration-700 ease-out sm:px-8"
                style={{ opacity: revealed ? 1 : 0, transitionDelay: `${delay}ms` }}
              >
                {!isLast && <span aria-hidden="true" className="absolute left-[calc(2rem+3px)] top-[2.15rem] hidden h-full w-px bg-black/10 md:block" />}
                <span aria-hidden="true" className="relative mt-[0.55rem] hidden h-[7px] w-[7px] shrink-0 rounded-full bg-black/20 md:block" />
                <div className="transition-opacity duration-300 ease-in group-hover:opacity-60">
                  <span className="text-xs text-black/40">{pad(i + 1)}</span>
                  <p className="m-0 text-lg text-black/55">{row.traditional}</p>
                  <p className="mt-1 text-sm text-black/45">{row.traditionalNote}</p>
                </div>
              </div>

              {/* Junior Dream side: bold, line draws in */}
              <div
                className="relative flex gap-5 bg-black px-6 py-6 text-white transition-all duration-700 ease-out sm:px-8 md:pl-14"
                style={{
                  opacity: revealed ? 1 : 0,
                  transform: revealed ? "translateX(0)" : "translateX(-12px)",
                  transitionDelay: `${delay + 120}ms`,
                }}
              >
                {/* Arrow badge on the boundary between the two sides */}
                <span
                  aria-hidden="true"
                  className="absolute left-6 top-0 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-black/30 bg-white text-black shadow-sm transition-transform duration-300 ease-in group-hover:scale-110 sm:left-8 md:left-0 md:top-1/2 md:-translate-x-1/2"
                >
                  <ArrowDown size={15} className="md:hidden" />
                  <ArrowRight size={15} className="hidden transition-transform duration-300 ease-in group-hover:translate-x-0.5 md:block" />
                </span>

                {!isLast && (
                  <span aria-hidden="true" className="absolute left-[calc(3.5rem+3px)] top-[2.15rem] hidden h-full w-px bg-white/10 md:block">
                    <span
                      className="block h-full w-full origin-top bg-white/60 transition-transform duration-500 ease-out motion-reduce:transition-none"
                      style={{ transform: revealed ? "scaleY(1)" : "scaleY(0)", transitionDelay: `${delay + 400}ms` }}
                    />
                  </span>
                )}
                <span aria-hidden="true" className="relative mt-[0.55rem] hidden h-[7px] w-[7px] shrink-0 rounded-full bg-white transition-shadow duration-300 ease-in group-hover:shadow-[0_0_0_4px_rgba(255,255,255,0.15)] md:block" />

                <div className="pt-3 md:pt-0">
                  <span className="text-xs text-white/50 md:hidden">Junior Dream</span>
                  <span className="hidden text-xs text-white/50 md:inline">{pad(i + 1)}</span>
                  <p className="m-0 text-lg text-white/85 transition-colors duration-300 ease-in group-hover:text-white">{row.juniorDream}</p>
                  <p className="mt-1 text-sm text-white/55 transition-colors duration-300 ease-in group-hover:text-white/75">{row.juniorDreamNote}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Footer: where the mentor perspective comes from */}
      <div className="grid md:grid-cols-2">
        <div className="hidden bg-white px-6 pb-7 pt-4 sm:px-8 md:block" />
        <div className="bg-black px-6 pb-7 pt-4 sm:px-8 md:pl-14">
          <p className="m-0 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-white/60">Mentors from</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {specializations.map((specialization) => (
              <span key={specialization} className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70">
                {specialization}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
