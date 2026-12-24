export interface Testimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  img: string;
  alt: string;
}

/** Only add verified testimonials, with the person's consent. The homepage section stays hidden while this is empty. */
export const testimonials: Testimonial[] = [];
