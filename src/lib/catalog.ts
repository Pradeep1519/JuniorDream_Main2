import { useApi } from "@/lib/api";

export interface Program {
  id: number;
  name: string;
  slug: string;
  short_description: string;
  description?: string;
  cover_image_url: string | null;
  courses_count: number;
}

export interface CourseSummary {
  id: number;
  name: string;
  slug: string;
  category: { value: string; label: string };
  available_for_classes: number[];
  duration_months: number;
  monthly_fee: number;
  currency: string;
  learning_modes: string[];
  featured_tags: Array<{ name: string; slug: string }>;
}

export interface CourseDetails extends CourseSummary {
  description: string;
  program: { name: string; slug: string };
  what_students_will_learn: string[];
  curriculum: Array<{ title: string; description: string | null; topics: string[] }>;
  roadmap: Array<{ phase: string | null; title: string; description: string | null }>;
  faqs: Array<{ question: string; answer: string }>;
}

export interface CoursePage {
  data: CourseSummary[];
  meta: { current_page: number; last_page: number; total: number };
}

export const courseCategories = [
  { value: "dream_foundation", label: "Dream Foundation", classes: [6, 7, 8] },
  { value: "dream_explorer", label: "Dream Explorer", classes: [9, 10] },
  { value: "dream_achiever", label: "Dream Achiever", classes: [11, 12] },
];

export const usePrograms = () => useApi<{ data: Program[] }>("/programs");
export const useProgram = (slug: string) => useApi<{ data: Program }>(`/programs/${encodeURIComponent(slug)}`);
export const useCourse = (slug: string) => useApi<{ data: CourseDetails }>(`/academic-courses/${encodeURIComponent(slug)}`);

export function useProgramCourses(slug: string, filters: { classLevel?: number; category?: string; page: number }) {
  const query = new URLSearchParams();
  if (filters.classLevel) query.set("class", String(filters.classLevel));
  if (filters.category) query.set("category", filters.category);
  if (filters.page > 1) query.set("page", String(filters.page));
  const suffix = query.toString();
  return useApi<CoursePage>(`/programs/${encodeURIComponent(slug)}/courses${suffix ? `?${suffix}` : ""}`);
}

export function formatClasses(classes: number[]): string {
  if (classes.length === 0) return "";
  if (classes.length === 1) return `Class ${classes[0]}`;
  const consecutive = classes.every((value, index) => index === 0 || value === classes[index - 1] + 1);
  return `Classes ${consecutive ? `${classes[0]}–${classes[classes.length - 1]}` : classes.join(", ")}`;
}

export function formatDuration(months: number): string {
  return `${months} ${months === 1 ? "month" : "months"}`;
}

export function formatMonthlyFee(amount: number, currency: string): string {
  if (amount === 0) return "Free";
  const price = new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  return `${price}/month`;
}
