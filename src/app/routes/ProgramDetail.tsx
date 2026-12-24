import { useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { ComingSoon } from "@/app/routes/ComingSoon";
import { EngineeringProgram } from "@/app/routes/EngineeringProgram";
import { NotFound } from "@/app/routes/NotFound";
import { Container } from "@/components/common/Container";
import { LoadError, PageLoading } from "@/components/common/PageStatus";
import { streams } from "@/data/streams";
import { courseCategories, formatClasses, formatDuration, formatMonthlyFee, useProgram, useProgramCourses } from "@/lib/catalog";
import type { CourseSummary, Program } from "@/lib/catalog";

const serif = { fontFamily: "'Playfair Display', Georgia, serif" } as const;
const pill = "whitespace-nowrap rounded-full border px-4 py-2 text-[0.68rem] font-medium uppercase tracking-[0.14em] transition-colors";
const pillTone = (selected: boolean) => selected ? "border-black bg-black text-white" : "border-black/10 bg-white text-black/60 hover:border-black/40";

export function ProgramDetail() {
  const { streamId = "" } = useParams<{ streamId: string }>();
  const { status, body, notFound } = useProgram(streamId);

  if (status === "loading") return <PageLoading />;

  // The built-in Engineering catalogue stays in use until Engineering courses exist in the admin panel.
  if (body && !(streamId === "engineering" && body.data.courses_count === 0)) {
    return <ProgramView key={streamId} program={body.data} />;
  }
  if (streamId === "engineering") return <EngineeringProgram />;
  if (streams.some((stream) => stream.id === streamId)) return <ComingSoon />;
  return notFound ? <NotFound /> : <LoadError />;
}

function ProgramView({ program }: { program: Program }) {
  const image = program.cover_image_url ?? streams.find((stream) => stream.id === program.slug)?.img;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${program.name} | Junior Dream`;
    return () => { document.title = previousTitle; };
  }, [program.name]);

  return (
    <Container className="py-12 md:py-16">
      <div className="mx-auto max-w-6xl">
        <Link to="/programs" className="text-[0.72rem] font-medium uppercase tracking-[0.18em] text-black/60 no-underline hover:text-black">← All programs</Link>

        <div className={`mt-7 grid gap-8 ${image ? "lg:grid-cols-[1.1fr_0.9fr] lg:items-center" : ""}`}>
          <div>
            <h1 className="m-0 text-4xl font-light leading-tight text-black md:text-5xl" style={serif}>{program.name}</h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-black/65">{program.short_description}</p>
          </div>
          {image && (
            <div className="overflow-hidden rounded-[28px] border border-black/10 bg-[#F1F0EC]">
              <img src={image} alt="" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} className="h-[260px] w-full object-cover md:h-[340px]" />
            </div>
          )}
        </div>

        {program.description && (
          <section className="mt-10 rounded-[28px] border border-black/10 bg-white p-6 md:p-8">
            <h2 className="m-0 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-black/60">About this program</h2>
            <p className="mb-0 mt-5 max-w-3xl whitespace-pre-line text-base leading-7 text-black/65">{program.description}</p>
          </section>
        )}

        {program.courses_count > 0 ? <CourseCatalogue slug={program.slug} /> : <NoCoursesYet slug={program.slug} />}
      </div>
    </Container>
  );
}

function NoCoursesYet({ slug }: { slug: string }) {
  // Only these two streams have an interest form. See ApplicationForm.
  const takesInterest = slug === "medical" || slug === "civil-services";
  return (
    <section className="mt-10 rounded-[24px] border border-dashed border-black/15 bg-white p-10 text-center">
      <h2 className="m-0 text-2xl font-light text-black" style={serif}>Courses are coming soon</h2>
      <p className="mt-3 text-sm leading-7 text-black/55">Tell us you are interested and the team will get in touch.</p>
      <Link to={takesInterest ? `/apply?stream=${slug}` : "/contact"} className="mt-5 inline-flex min-h-11 items-center bg-black px-5 py-3 text-xs font-medium uppercase tracking-[0.1em] text-white no-underline hover:bg-black/80">
        {takesInterest ? "Register interest" : "Contact us"}
      </Link>
    </section>
  );
}

interface Filters {
  category?: string;
  classLevel?: number;
  page?: number;
}

function CourseCatalogue({ slug }: { slug: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  // Ignore values the API would reject, for example from an edited link.
  const category = courseCategories.find((item) => item.value === searchParams.get("category"));
  const classOptions = category?.classes ?? [6, 7, 8, 9, 10, 11, 12];
  const classLevel = classOptions.find((value) => String(value) === searchParams.get("class"));
  const page = Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1);
  const { status, body } = useProgramCourses(slug, { classLevel, category: category?.value, page });

  const update = (next: Filters) => {
    const params: Record<string, string> = {};
    if (next.category) params.category = next.category;
    if (next.classLevel) params.class = String(next.classLevel);
    if (next.page && next.page > 1) params.page = String(next.page);
    setSearchParams(params, { replace: true, preventScrollReset: true });
  };
  const chooseCategory = (next?: (typeof courseCategories)[number]) => {
    const keepClass = classLevel !== undefined && (!next || next.classes.includes(classLevel));
    update({ category: next?.value, classLevel: keepClass ? classLevel : undefined });
  };
  const goToPage = (next: number) => update({ category: category?.value, classLevel, page: next });

  return (
    <section className="mt-12" aria-labelledby="courses-heading">
      <h2 id="courses-heading" className="m-0 text-3xl font-light text-black" style={serif}>Courses</h2>

      <div className="mt-6 space-y-3">
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!category} onClick={() => chooseCategory()} className={`${pill} ${pillTone(!category)}`}>All categories</button>
          {courseCategories.map((item) => (
            <button key={item.value} type="button" aria-pressed={category === item} onClick={() => chooseCategory(item)} className={`${pill} ${pillTone(category === item)}`}>{item.label}</button>
          ))}
        </div>
        <div role="group" aria-label="Filter by class" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!classLevel} onClick={() => update({ category: category?.value })} className={`${pill} ${pillTone(!classLevel)}`}>All classes</button>
          {classOptions.map((value) => (
            <button key={value} type="button" aria-pressed={classLevel === value} onClick={() => update({ category: category?.value, classLevel: value })} className={`${pill} ${pillTone(classLevel === value)}`}>Class {value}</button>
          ))}
        </div>
      </div>

      <div className="mt-8" aria-live="polite">
        {status === "loading" && <PageLoading compact />}
        {status === "error" && <LoadError compact />}
        {body && body.data.length === 0 && (
          <div className="rounded-[24px] border border-dashed border-black/15 bg-white p-10 text-center text-sm text-black/55">
            <p className="m-0">No courses match these filters.</p>
            <button type="button" onClick={() => update({})} className="mt-3 text-black underline underline-offset-4">Show all courses</button>
          </div>
        )}
        {body && body.data.length > 0 && (
          <>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {body.data.map((course) => <CourseCard key={course.id} course={course} />)}
            </div>
            {body.meta.last_page > 1 && (
              <nav aria-label="Course pages" className="mt-10 flex items-center justify-center gap-5 text-sm text-black/60">
                <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)} className={`${pill} border-black/15 bg-white text-black disabled:opacity-35`}>Previous</button>
                <span>Page {body.meta.current_page} of {body.meta.last_page}</span>
                <button type="button" disabled={page >= body.meta.last_page} onClick={() => goToPage(page + 1)} className={`${pill} border-black/15 bg-white text-black disabled:opacity-35`}>Next</button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function CourseCard({ course }: { course: CourseSummary }) {
  const facts = [
    ["Duration", formatDuration(course.duration_months)],
    ["Mode", course.learning_modes.join(", ")],
    ["Fee", formatMonthlyFee(course.monthly_fee, course.currency)],
  ].filter(([, value]) => value);

  return (
    <article className="flex min-w-0 flex-col rounded-[26px] border border-black/10 bg-white p-6 shadow-[0_18px_40px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between gap-3 text-[0.62rem] font-medium uppercase tracking-[0.15em] text-black/50">
        <span>{formatClasses(course.available_for_classes)}</span>
        <span className="text-right">{course.category.label}</span>
      </div>
      <h3 className="mb-0 mt-4 text-2xl font-light text-black">{course.name}</h3>
      {course.featured_tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {course.featured_tags.map((tag) => <span key={tag.slug} className="rounded-full border border-black/10 bg-[#F7F7F7] px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.08em] text-black/60">{tag.name}</span>)}
        </div>
      )}
      <dl className="mb-0 mt-6 space-y-2 border-t border-black/10 pt-4 text-sm text-black/60">
        {facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt>{label}</dt><dd className="m-0 text-right text-black">{value}</dd></div>)}
      </dl>
      <div className="mt-auto pt-6">
        <Link to={`/courses/${course.slug}`} aria-label={`View details of ${course.name}`} className="flex items-center justify-center rounded-full bg-black px-4 py-3 text-[0.68rem] font-medium uppercase tracking-[0.14em] text-white no-underline transition-colors hover:bg-black/85">View details →</Link>
      </div>
    </article>
  );
}

export default ProgramDetail;
