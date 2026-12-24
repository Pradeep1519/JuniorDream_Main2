import { useEffect } from "react";
import { useLocation } from "react-router";

const DEFAULT_TITLE = "Junior Dream Private Limited - Empowering Young Minds";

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

export function RouteTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = titles.find(([pattern]) => pattern.test(pathname))?.[1] ?? DEFAULT_TITLE;
  }, [pathname]);

  return null;
}
