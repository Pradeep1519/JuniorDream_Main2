import { useEffect, useRef, useState } from "react";
import { Container } from "@/components/common/Container";

interface Voice {
  stage: string;
  line: string;
}

const voices: Voice[] = [
  { stage: "Stuck", line: "I don’t understand this." },
  { stage: "A spark", line: "Wait… I think I get it." },
  { stage: "Initiative", line: "Can I try this myself?" },
  { stage: "Curiosity", line: "Why does this algorithm work?" },
  { stage: "Confidence", line: "I think I can solve this." },
  { stage: "Creation", line: "I want to build something." },
];

// Each thought is a little larger than the last: the voice grows louder as confidence grows.
const sizes = [
  "text-2xl md:text-3xl",
  "text-2xl md:text-[2.15rem]",
  "text-[1.7rem] md:text-[2.4rem]",
  "text-[1.8rem] md:text-[2.7rem]",
  "text-[1.95rem] md:text-[3rem]",
  "text-[2.1rem] md:text-[3.5rem]",
];

const serif = { fontFamily: "'Playfair Display', Georgia, serif" } as const;
/** A line lights up once its middle scrolls above this share of the viewport height. */
const LIGHT_AT = 0.65;

/** "The quiet transformation": the student's inner voice, lighting up line by line as the page scrolls. */
export function TransformationVoices() {
  const listRef = useRef<HTMLOListElement>(null);
  const lineRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [litCount, setLitCount] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLitCount(voices.length);
      setProgress(1);
      return;
    }

    let frame = 0;
    const measure = () => {
      frame = 0;
      const threshold = window.innerHeight * LIGHT_AT;
      let count = 0;
      for (const el of lineRefs.current) {
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top + rect.height / 2 < threshold) count += 1;
      }
      setLitCount(count);

      const list = listRef.current;
      if (list) {
        const rect = list.getBoundingClientRect();
        setProgress(Math.min(Math.max((threshold - rect.top) / rect.height, 0), 1));
      }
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

  return (
    <section className="bg-[#111111] py-24 text-white md:py-32">
      <Container>
        <div className="max-w-2xl">
          <p className="m-0 text-[0.66rem] font-medium uppercase tracking-[0.2em] text-white/60">The quiet transformation</p>
          <h2 className="mt-4 text-4xl font-light leading-tight md:text-6xl">And then something changes.</h2>
          <p className="mt-6 text-base leading-8 text-white/60">
            The objective is not simply to finish a chapter. It is to reach the moment when a student starts asking better questions.
          </p>
        </div>

        <ol ref={listRef} className="relative mt-16 list-none p-0 pl-8 md:mt-20 md:pl-14">
          {/* Progress line: fills as the thoughts light up */}
          <span aria-hidden="true" className="absolute bottom-0 left-[3px] top-0 w-px bg-white/10">
            <span className="block h-full w-full origin-top bg-white/70 transition-transform duration-300 ease-out" style={{ transform: `scaleY(${progress})` }} />
          </span>

          {voices.map((voice, i) => {
            const lit = i < litCount;
            const isLast = i === voices.length - 1;
            return (
              <li
                key={voice.line}
                ref={(node) => {
                  lineRefs.current[i] = node;
                }}
                className={`relative py-5 md:py-7 ${i % 2 === 1 ? "md:pl-[12%]" : ""}`}
              >
                {/* Marker on the progress line */}
                <span
                  aria-hidden="true"
                  className="absolute -left-8 top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full transition-all duration-500 ease-out md:-left-14"
                  style={{
                    background: lit ? "#FFFFFF" : "#111111",
                    boxShadow: lit ? "0 0 0 4px rgba(255,255,255,0.12)" : "inset 0 0 0 1px rgba(255,255,255,0.3)",
                  }}
                />
                <div className="flex items-baseline gap-4">
                  <span className="text-[0.62rem] font-medium uppercase tracking-[0.16em] transition-colors duration-500 ease-out" style={{ color: lit ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.25)" }}>
                    {String(i + 1).padStart(2, "0")} · {voice.stage}
                  </span>
                </div>
                <p
                  className={`m-0 mt-2 font-light leading-tight transition-all duration-700 ease-out ${sizes[i]} ${isLast ? "italic" : ""}`}
                  style={{
                    ...serif,
                    color: lit ? "#FFFFFF" : "rgba(255,255,255,0.18)",
                    transform: lit ? "translateX(0)" : "translateX(-10px)",
                  }}
                >
                  “{voice.line}”
                </p>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}
