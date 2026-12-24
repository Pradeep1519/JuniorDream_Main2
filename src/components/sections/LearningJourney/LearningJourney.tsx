import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Container } from "@/components/common/Container";

interface JourneyStep {
  title: string;
  summary: string;
  description: string;
  details: string[];
}

// Details stay within what the site already states (batch-dependent projects, progress reports, class-wise plans).
const steps: JourneyStep[] = [
  {
    title: "Discover",
    summary: "Find what sparks curiosity.",
    description: "Every journey starts with a conversation about the learner's class, interests and the questions they already ask.",
    details: ["An introductory conversation with the family", "A look at class level and current comfort with concepts"],
  },
  {
    title: "Understand",
    summary: "Know why an idea works.",
    description: "Concepts are explained from the ground up, so students see the reasoning instead of memorising steps.",
    details: ["Clear, step-by-step concept explanations", "Questions are encouraged, not rushed past"],
  },
  {
    title: "Learn",
    summary: "Build knowledge step by step.",
    description: "Structured lessons follow a class-wise plan, so each topic builds on the one before it.",
    details: ["Lessons organised by class and batch", "School foundations connected to new ideas"],
  },
  {
    title: "Practice",
    summary: "Turn ideas into skill.",
    description: "Understanding becomes ability through guided exercises and hands-on tasks.",
    details: ["Guided exercises after each concept", "Coding and problem-solving tasks"],
  },
  {
    title: "Build",
    summary: "Make something real.",
    description: "Where projects are part of the batch, students apply what they have learned to make something of their own.",
    details: ["Projects in batches that include them", "Applying several ideas together"],
  },
  {
    title: "Reflect",
    summary: "See what has clicked.",
    description: "Regular check-ins show what is becoming clearer and where another explanation or attempt would help.",
    details: ["Check-ins on understanding", "Progress reports in plans that include them"],
  },
  {
    title: "Grow",
    summary: "Carry it forward.",
    description: "Confidence from each stage carries into the next class, the next topic and the next challenge.",
    details: ["Readiness for the next stage of learning", "Fresh challenges as the learner grows"],
  },
];

const serif = { fontFamily: "'Playfair Display', Georgia, serif" } as const;
const sans = { fontFamily: "'Inter', Helvetica, Arial, sans-serif" } as const;

/** Scroll distance given to each step while the section is pinned, in viewport heights. */
const VH_PER_STEP = 40;
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

const pad = (n: number) => String(n).padStart(2, "0");

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function Eyebrow({ children }: { children: string }) {
  return <p className="m-0 text-[0.66rem] font-medium uppercase tracking-[0.22em] text-black/60">{children}</p>;
}

function Heading() {
  return (
    <div className="max-w-2xl">
      <Eyebrow>The learning journey</Eyebrow>
      <h2 className="mt-4 text-3xl font-light leading-tight sm:text-4xl" style={serif}>
        Small steps make progress easier to see.
      </h2>
    </div>
  );
}

export function LearningJourney() {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  // Phones/tablets and reduced-motion users get a simple expandable list instead of the pinned scroll.
  return isDesktop && !reducedMotion ? <PinnedJourney /> : <ListJourney />;
}

/** Desktop: the section pins in place and scrolling moves through the steps. */
function PinnedJourney() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      setProgress(distance > 0 ? Math.min(Math.max(-rect.top / distance, 0), 1) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const active = Math.min(steps.length - 1, Math.floor(progress * steps.length));

  const goTo = useCallback((index: number) => {
    const el = wrapperRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const distance = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + ((index + 0.5) / steps.length) * distance, behavior: "smooth" });
  }, []);

  return (
    <section ref={wrapperRef} className="relative" style={{ height: `${100 + steps.length * VH_PER_STEP}vh` }}>
      {/* pt-[82px] clears the fixed site header */}
      <div className="sticky top-0 flex h-screen items-center pt-[82px]">
        <Container className="w-full">
          <Heading />

          <div className="mt-12 grid grid-cols-[260px_1fr] gap-16 xl:gap-24">
            {/* Step rail */}
            <ol className="relative m-0 list-none p-0" aria-label="Learning journey steps">
              <span aria-hidden="true" className="absolute bottom-[18px] left-[7px] top-[18px] w-px bg-black/10">
                <span
                  className="block h-full w-full origin-top bg-black"
                  style={{ transform: `scaleY(${progress})` }}
                />
              </span>
              {steps.map((step, i) => {
                const state = i < active ? "done" : i === active ? "active" : "next";
                return (
                  <li key={step.title}>
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-current={state === "active" ? "step" : undefined}
                      className="group flex w-full items-center gap-5 py-2 text-left"
                    >
                      <span
                        className={`relative z-10 h-[15px] w-[15px] shrink-0 rounded-full border transition-all duration-300 ease-in ${
                          state === "active"
                            ? "scale-125 border-black bg-black shadow-[0_0_0_5px_rgba(0,0,0,0.08)]"
                            : state === "done"
                              ? "border-black bg-black"
                              : "border-black/25 bg-white group-hover:border-black/60"
                        }`}
                      />
                      <span
                        className={`text-base transition-all duration-300 ease-in ${
                          state === "active" ? "translate-x-1 font-medium text-black" : "text-black/45 group-hover:text-black/75"
                        }`}
                        style={sans}
                      >
                        {step.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Active step detail: panels share one grid cell and cross-fade */}
            <div className="grid" aria-live="polite">
              {steps.map((step, i) => {
                const isActive = i === active;
                const offset = i < active ? -24 : i > active ? 24 : 0;
                return (
                  <article
                    key={step.title}
                    className="[grid-area:1/1]"
                    aria-hidden={!isActive}
                    style={{
                      opacity: isActive ? 1 : 0,
                      transform: `translateY(${offset}px)`,
                      transition: `opacity 500ms ${EASE}, transform 500ms ${EASE}`,
                      pointerEvents: isActive ? "auto" : "none",
                    }}
                  >
                    <StepDetail step={step} index={i} isActive={isActive} />
                  </article>
                );
              })}

              <div className="mt-10 flex items-center gap-4 [grid-area:2/1]">
                <span className="text-[0.62rem] font-medium uppercase tracking-[0.16em] text-black/60">
                  Step {active + 1} of {steps.length}
                </span>
                <span className="h-px flex-1 bg-black/10">
                  <span className="block h-full origin-left bg-black" style={{ transform: `scaleX(${progress})` }} />
                </span>
              </div>
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}

function StepDetail({ step, index, isActive }: { step: JourneyStep; index: number; isActive: boolean }) {
  return (
    <>
      <div className="flex items-baseline gap-5">
        <span className="text-6xl font-light leading-none text-black/15" style={serif} aria-hidden="true">
          {pad(index + 1)}
        </span>
        <h3 className="m-0 text-3xl font-light text-black xl:text-4xl" style={serif}>
          {step.title}
        </h3>
      </div>
      <p className="mt-5 text-lg font-medium text-black" style={sans}>{step.summary}</p>
      <p className="mt-2 max-w-xl text-base leading-7 text-black/60" style={sans}>{step.description}</p>

      <p className="mt-8 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-black/60">What it looks like</p>
      <ul className="mt-3 list-none space-y-2 p-0">
        {step.details.map((detail, j) => (
          <li
            key={detail}
            className="flex items-center gap-3 text-sm text-black/75"
            style={{
              ...sans,
              opacity: isActive ? 1 : 0,
              transform: isActive ? "translateX(0)" : "translateX(-8px)",
              transition: `opacity 400ms ${EASE} ${150 + j * 90}ms, transform 400ms ${EASE} ${150 + j * 90}ms`,
            }}
          >
            <span aria-hidden="true" className="h-px w-4 bg-black/40" />
            {detail}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Mobile / tablet / reduced motion: vertical timeline with tap-to-expand steps. */
function ListJourney() {
  const [open, setOpen] = useState(0);

  return (
    <section className="py-14 md:py-20">
      <Container>
        <Heading />
        <ol className="relative mt-10 list-none p-0">
          <span aria-hidden="true" className="absolute bottom-6 left-[7px] top-6 w-px bg-black/15" />
          {steps.map((step, i) => {
            const isOpen = open === i;
            const panelId = `journey-step-${i}`;
            return (
              <li key={step.title} className="relative">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex w-full items-center gap-5 py-4 text-left"
                >
                  <span
                    className={`relative z-10 h-[15px] w-[15px] shrink-0 rounded-full border transition-colors duration-300 ease-in ${
                      isOpen || i < open ? "border-black bg-black" : "border-black/25 bg-white"
                    }`}
                  />
                  <span className="text-[0.62rem] font-medium tracking-[0.14em] text-black/55">{pad(i + 1)}</span>
                  <span className="flex-1 text-lg font-medium text-black" style={sans}>{step.title}</span>
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    className={`text-black/50 transition-transform duration-300 ease-in-out ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <div
                  id={panelId}
                  className="grid transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none"
                  style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                >
                  <div className="overflow-hidden pl-[35px]">
                    <p className="m-0 font-medium text-black" style={sans}>{step.summary}</p>
                    <p className="mt-1 text-sm leading-6 text-black/60" style={sans}>{step.description}</p>
                    <ul className="mb-4 mt-3 list-none space-y-1.5 p-0">
                      {step.details.map((detail) => (
                        <li key={detail} className="flex items-center gap-3 text-sm text-black/75" style={sans}>
                          <span aria-hidden="true" className="h-px w-3 bg-black/40" />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}
