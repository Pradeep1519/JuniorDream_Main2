import { useEffect } from "react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import { NotFound } from "@/app/routes/NotFound";
import { Container } from "@/components/common/Container";
import { LoadError, PageLoading } from "@/components/common/PageStatus";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { formatClasses, formatDuration, formatMonthlyFee, useCourse } from "@/lib/catalog";
import type { CourseDetails } from "@/lib/catalog";

const eyebrow = "text-[0.68rem] font-medium uppercase tracking-[0.2em] text-black/60";
const tile = "rounded-2xl border border-black/10 bg-[#F9F9F9] p-4";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[28px] border border-black/10 bg-white p-6 md:p-8">
      <h2 className={`mb-5 mt-0 ${eyebrow}`}>{title}</h2>
      {children}
    </section>
  );
}

export function CourseDetail() {
  const { courseSlug = "" } = useParams<{ courseSlug: string }>();
  const { status, body, notFound } = useCourse(courseSlug);

  if (status === "loading") return <PageLoading />;
  if (!body) return notFound ? <NotFound /> : <LoadError />;
  return <CourseView course={body.data} />;
}

function CourseView({ course }: { course: CourseDetails }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${course.name} | Junior Dream`;
    return () => { document.title = previousTitle; };
  }, [course.name]);

  const apply = new URLSearchParams({ stream: course.program.slug, batch: course.name });
  if (course.available_for_classes.length === 1) apply.set("class", String(course.available_for_classes[0]));

  const facts = [
    ["Classes", formatClasses(course.available_for_classes)],
    ["Duration", formatDuration(course.duration_months)],
    ["Learning mode", course.learning_modes.join(", ")],
  ].filter(([, value]) => value);

  return (
    <Container className="py-12 md:py-16">
      <div className="mx-auto max-w-6xl">
        <Link to={`/programs/${course.program.slug}`} className="text-[0.72rem] font-medium uppercase tracking-[0.18em] text-black/60 no-underline hover:text-black">← Back to {course.program.name}</Link>

        <div className="mt-7 grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-8">
            <header>
              <p className={`m-0 ${eyebrow}`}>{course.category.label}</p>
              <h1 className="mt-3 text-4xl font-light leading-tight text-black md:text-5xl" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>{course.name}</h1>
              {course.featured_tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {course.featured_tags.map((tag) => <span key={tag.slug} className="rounded-full border border-black/10 bg-[#F9F9F9] px-3 py-1.5 text-[0.6rem] font-medium uppercase tracking-[0.12em] text-black/60">{tag.name}</span>)}
                </div>
              )}
            </header>

            <Panel title="About this course">
              <p className="m-0 whitespace-pre-line text-base leading-7 text-black/65">{course.description}</p>
            </Panel>

            {course.what_students_will_learn.length > 0 && (
              <Panel title="What students will learn">
                <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
                  {course.what_students_will_learn.map((outcome, index) => (
                    <li key={index} className={`${tile} text-sm leading-6 text-black/70`}><span className="mr-2 text-black/30" aria-hidden="true">✓</span>{outcome}</li>
                  ))}
                </ul>
              </Panel>
            )}

            {course.curriculum.length > 0 && (
              <Panel title="Complete curriculum">
                <div className="space-y-4">
                  {course.curriculum.map((module, index) => (
                    <details key={index} className={tile} open>
                      <summary className="cursor-pointer list-none text-base font-medium text-black">{module.title}</summary>
                      {module.description && <p className="mb-0 mt-3 whitespace-pre-line text-sm leading-6 text-black/65">{module.description}</p>}
                      {module.topics.length > 0 && (
                        <ul className="mb-0 mt-4 list-none space-y-2 p-0 text-sm leading-6 text-black/65">
                          {module.topics.map((topic, topicIndex) => (
                            <li key={topicIndex} className="flex gap-3"><span className="text-black/40" aria-hidden="true">—</span><span>{topic}</span></li>
                          ))}
                        </ul>
                      )}
                    </details>
                  ))}
                </div>
              </Panel>
            )}

            {course.roadmap.length > 0 && (
              <Panel title="Learning roadmap">
                <ol className="m-0 list-none space-y-5 p-0">
                  {course.roadmap.map((step, index) => (
                    <li key={index} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-[0.62rem] font-medium text-white" aria-hidden="true">{index + 1}</span>
                      <div className={`min-w-0 flex-1 ${tile}`}>
                        {step.phase && <p className="m-0 text-[0.6rem] font-medium uppercase tracking-[0.18em] text-black/60">{step.phase}</p>}
                        <h3 className="mb-0 mt-1 text-lg font-medium text-black">{step.title}</h3>
                        {step.description && <p className="mb-0 mt-2 whitespace-pre-line text-sm leading-6 text-black/65">{step.description}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              </Panel>
            )}

            {course.faqs.length > 0 && (
              <Panel title="FAQs">
                <Accordion type="single" collapsible className="w-full space-y-3">
                  {course.faqs.map((faq, index) => (
                    <AccordionItem key={index} value={String(index)} className="overflow-hidden rounded-2xl border border-black/10 bg-[#F9F9F9] px-4">
                      <AccordionTrigger className="py-4 text-left text-base font-medium text-black hover:no-underline [&>svg]:text-black/60">{faq.question}</AccordionTrigger>
                      <AccordionContent className="whitespace-pre-line pb-4 pr-2 text-sm leading-6 text-black/65">{faq.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </Panel>
            )}
          </div>

          <aside className="h-fit rounded-[28px] border border-black/10 bg-white p-6 shadow-[0_14px_40px_rgba(0,0,0,0.04)] xl:sticky xl:top-24">
            <p className={`m-0 ${eyebrow}`}>Course fee</p>
            <p className="mb-0 mt-2 text-3xl font-medium text-black">{formatMonthlyFee(course.monthly_fee, course.currency)}</p>
            <dl className="mb-0 mt-5 space-y-3 border-t border-black/10 pt-5 text-sm">
              {facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-black/50">{label}</dt><dd className="m-0 text-right text-black">{value}</dd></div>)}
            </dl>
            <Link to={`/apply?${apply}`} className="mt-6 flex items-center justify-center rounded-full bg-black px-4 py-3 text-[0.68rem] font-medium uppercase tracking-[0.14em] text-white no-underline transition-colors hover:bg-black/85">Enroll now</Link>
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("open-ai-counsellor"))} className="mt-3 w-full rounded-full border border-black/15 px-4 py-3 text-[0.68rem] font-medium uppercase tracking-[0.14em] text-black transition-colors hover:border-black">Ask AI about this course</button>
          </aside>
        </div>
      </div>
    </Container>
  );
}

export default CourseDetail;
