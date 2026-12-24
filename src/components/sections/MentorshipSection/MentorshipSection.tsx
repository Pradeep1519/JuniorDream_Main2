import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Container } from "@/components/common/Container";
import { SectionTitle } from "@/components/common/SectionTitle";
import { MentorCard } from "./MentorCard";
import { mentors as allMentors } from "@/data/mentors";

// The section stays hidden until real profiles replace the placeholders.
const mentors = allMentors.filter((mentor) => !mentor.placeholder);

const GAP_PX = 24;

function getCardsPerView() {
  if (typeof window === "undefined") return 3;
  if (window.matchMedia("(min-width: 1024px)").matches) return 3;
  if (window.matchMedia("(min-width: 640px)").matches) return 2;
  return 1;
}

export function MentorshipSection() {
  const [perView, setPerView] = useState(getCardsPerView);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const update = () => setPerView(getCardsPerView());
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const hasMentors = mentors.length > 0;
  const maxIndex = Math.max(0, mentors.length - perView);
  const slideCount = maxIndex + 1;

  // Keep the active slide in range when the viewport changes cards-per-view.
  useEffect(() => {
    setIndex((current) => Math.min(current, maxIndex));
  }, [maxIndex]);

  const goPrev = () => setIndex((current) => Math.max(0, current - 1));
  const goNext = () => setIndex((current) => Math.min(maxIndex, current + 1));

  if (!hasMentors) return null;

  const cardBasis = `calc((100% - ${(perView - 1) * GAP_PX}px) / ${perView})`;
  const offset = `calc(-${index} * (100% + ${GAP_PX}px) / ${perView})`;

  const controlButton =
    "flex h-11 w-11 items-center justify-center rounded-full border border-black/15 bg-white text-black transition-all duration-300 ease-in-out hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-black";

  return (
    <section className="bg-secondary py-28 lg:py-36">
      <Container>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionTitle
            label="Mentorship"
            title="Learn From <em>Achievers</em>"
            description="Our mentors are industry professionals and achievers who guide students towards their goals."
          />

          {slideCount > 1 && (
            <div className="flex shrink-0 items-center gap-6">
              <button type="button" onClick={goPrev} disabled={index === 0} className={controlButton} aria-label="Previous mentors">
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-2">
                {Array.from({ length: slideCount }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    aria-current={i === index}
                    className={`h-2.5 rounded-full transition-all duration-500 ease-in-out ${
                      i === index ? "w-8 bg-black" : "w-2.5 bg-black/20 hover:bg-black/40"
                    }`}
                  />
                ))}
              </div>

              <button type="button" onClick={goNext} disabled={index === maxIndex} className={controlButton} aria-label="Next mentors">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        <div className="mt-12 overflow-hidden" aria-roledescription="carousel" aria-label="Mentors">
          <div
            className="flex transition-transform duration-700 ease-in-out will-change-transform motion-reduce:transition-none"
            style={{ gap: `${GAP_PX}px`, transform: `translateX(${offset})` }}
          >
            {mentors.map((mentor, i) => {
              const visible = i >= index && i < index + perView;
              return (
                <div
                  key={mentor.id}
                  className="shrink-0"
                  style={{ flexBasis: cardBasis }}
                  aria-hidden={!visible}
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${mentors.length}`}
                >
                  <MentorCard {...mentor} />
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}
