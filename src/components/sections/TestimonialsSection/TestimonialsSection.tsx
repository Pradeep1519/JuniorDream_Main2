import type { CSSProperties } from "react";
import { Container } from "@/components/common/Container";
import { SectionTitle } from "@/components/common/SectionTitle";
import { TestimonialCard } from "./TestimonialCard";
import { testimonials } from "@/data/testimonials";

// Minimum cards in one half of the loop, so the track is always wider than the viewport.
const MIN_ITEMS_PER_HALF = 8;
// Seconds each card takes to scroll past — higher = slower.
const SECONDS_PER_CARD = 7;

export function TestimonialsSection() {
  if (testimonials.length === 0) return null;

  const repeats = Math.max(1, Math.ceil(MIN_ITEMS_PER_HALF / Math.max(testimonials.length, 1)));
  const half = Array.from({ length: repeats }, () => testimonials).flat();
  // Two identical halves: animating to -50% lands exactly where it started -> seamless loop.
  const track = [...half, ...half];
  const style = { "--testimonials-duration": `${half.length * SECONDS_PER_CARD}s` } as CSSProperties;

  return (
    <section className="py-28 lg:py-36">
      <Container>
        <SectionTitle
          label="Testimonials"
          title="What Our Students <em>Say</em>"
          description="Real stories from Junior Dream students and parents."
        />
      </Container>
      <div className="testimonials-marquee mt-12" style={style}>
        <ul className="testimonials-track">
          {track.map((testimonial, i) => (
            <li
              key={`${testimonial.id}-${i}`}
              className="testimonials-item"
              aria-hidden={i >= testimonials.length ? true : undefined}
            >
              <TestimonialCard {...testimonial} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
