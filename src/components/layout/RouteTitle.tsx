import { useEffect } from "react";
import { useLocation } from "react-router";

const SITE_ORIGIN = "https://juniordream.com";
const DEFAULT_TITLE = "Junior Dream Private Limited - Empowering Young Minds";
const DEFAULT_DESCRIPTION = "Junior Dream is a student success platform that helps young learners discover their potential, build skills, and achieve their career goals through mentorship, education, and guidance.";
const PROFESSIONAL_DESCRIPTION = "Practical technology programs from Junior Dream for college students and early-career learners, with projects and mentor guidance.";

/** Meta description per route (JD_SEO_050). About, FAQ and Contact set their own in the page. */
const descriptions: Array<[RegExp, string]> = [
  [/^\/programs\/?$/, "Explore Junior Dream programs for Classes 6 to 12. Engineering is open for enrollment; Medical and Civil Services are coming soon."],
  [/^\/programs\/engineering\/?$/, "Compare Junior Dream engineering courses for Classes 6 to 12: Essential, Advantage and Elite plans with monthly fees, duration and curriculum."],
  [/^\/programs\/engineering\/.+/, "Curriculum, duration, monthly fee and plan details for this Junior Dream engineering batch."],
  [/^\/programs\/medical\/?$/, "The Junior Dream Medical program for NEET UG aspirants is coming soon. Register your interest."],
  [/^\/programs\/civil/, "The Junior Dream Civil Services program for UPSC aspirants is coming soon. Register your interest."],
  [/^\/career\/?$/, "Career guidance from Junior Dream for students in Classes 6 to 12."],
  [/^\/mentorship\/?$/, "How Junior Dream mentorship works: industry professionals guiding students in Classes 6 to 12."],
  [/^\/stories\/?$/, "Student learning journeys at Junior Dream."],
  [/^\/apply\/?$/, "Apply to a Junior Dream program for Classes 6 to 12."],
  [/^\/privacy\/?$/, "How Junior Dream collects, uses and protects your information."],
  [/^\/terms\/?$/, "Junior Dream terms of service: enrollment, fees, cancellations and conduct."],
  [/^\/accessibility\/?$/, "Accessibility at Junior Dream, and how to tell us about a problem."],
  [/^\/aptitude-test\/?$/, "Take the free Junior Dream aptitude test."],
  [/^\/professional\/programs\/?$/, "Compare Junior Dream professional programs in data science, AI, web development, cloud, .NET, software engineering and QA automation."],
  [/^\/professional\/programs\/.+/, "Curriculum, projects, duration, fee and payment plans for this Junior Dream professional program."],
  [/^\/professional\/about\/?$/, "How Junior Dream Professional helps college students and early-career learners build practical technology skills."],
  [/^\/professional\/career\/?$/, "Career support for Junior Dream Professional learners."],
  [/^\/professional\/mentors\/?$/, "Meet the mentors behind Junior Dream Professional programs."],
  [/^\/professional\/faq\/?$/, "Answers about Junior Dream professional programs: duration, fees, EMI, projects, mentorship and placement support."],
  [/^\/professional\/contact\/?$/, "Contact the Junior Dream Professional team about courses, applications and mentorship."],
  [/^\/professional/, PROFESSIONAL_DESCRIPTION],
];

/** Tab title per route (JD_SEO_026). Pages with their own title (About, FAQ, course pages…) still override this. */
const titles: Array<[RegExp, string]> = [
  [/^\/$/, DEFAULT_TITLE],
  [/^\/programs\/?$/, "Programs | Junior Dream"],
  [/^\/programs\/engineering\/?$/, "Engineering Programs | Junior Dream"],
  [/^\/programs\/medical\/?$/, "Medical Program | Junior Dream"],
  [/^\/programs\/civil/, "Civil Services Program | Junior Dream"],
  [/^\/programs\/engineering\/.+/, "Engineering Batch | Junior Dream"],
  [/^\/career\/?$/, "Career Guidance | Junior Dream"],
  [/^\/mentorship\/?$/, "Mentorship | Junior Dream"],
  [/^\/stories\/?$/, "Student Stories | Junior Dream"],
  [/^\/apply\/?$/, "Apply Now | Junior Dream"],
  [/^\/application-success\/?$/, "Application Received | Junior Dream"],
  [/^\/login\/?$/, "Student Login | Junior Dream"],
  [/^\/forgot-password\/?$/, "Reset Password | Junior Dream"],
  [/^\/dashboard\/?$/, "Dashboard | Junior Dream"],
  [/^\/student-portal\/?$/, "Student Portal | Junior Dream"],
  [/^\/privacy\/?$/, "Privacy Policy | Junior Dream"],
  [/^\/terms\/?$/, "Terms of Service | Junior Dream"],
  [/^\/accessibility\/?$/, "Accessibility | Junior Dream"],
  [/^\/aptitude-test\/?$/, "Free Aptitude Test | Junior Dream Professional"],
  [/^\/professional\/?$/, "Junior Dream Professional - Career-Ready Programs"],
  [/^\/professional\/programs\/?$/, "Professional Programs | Junior Dream Professional"],
  [/^\/professional\/programs\/.+/, "Program Details | Junior Dream Professional"],
  [/^\/professional\/about\/?$/, "About | Junior Dream Professional"],
  [/^\/professional\/career\/?$/, "Career | Junior Dream Professional"],
  [/^\/professional\/mentors\/?$/, "Mentors | Junior Dream Professional"],
  [/^\/professional\/faq\/?$/, "FAQ | Junior Dream Professional"],
  [/^\/professional\/contact\/?$/, "Contact | Junior Dream Professional"],
  [/^\/professional\/apply/, "Apply | Junior Dream Professional"],
  [/^\/professional\/dashboard\/?$/, "Dashboard | Junior Dream Professional"],
  [/^\/professional\/(login|signup|forgot)/, "Account | Junior Dream Professional"],
];

function setMeta(attribute: "name" | "property", key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, key);
    document.head.append(tag);
  }
  tag.content = content;
}

function setCanonical(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.append(link);
  }
  link.href = url;
}

/** Sets the title, description, canonical URL and link-preview tags for the current route. */
export function RouteTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    const title = titles.find(([pattern]) => pattern.test(pathname))?.[1] ?? DEFAULT_TITLE;
    const description = descriptions.find(([pattern]) => pattern.test(pathname))?.[1] ?? DEFAULT_DESCRIPTION;
    // Query strings and trailing slashes are left out, so every variant of a URL points to one page.
    const url = `${SITE_ORIGIN}${pathname.replace(/\/+$/, "") || "/"}`;

    document.title = title;
    setCanonical(url);
    setMeta("name", "description", description);
    setMeta("property", "og:url", url);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
  }, [pathname]);

  return null;
}
