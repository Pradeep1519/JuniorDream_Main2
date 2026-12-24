import { Link, useLocation } from "react-router";
import { GraduationCap, Mail, MessageCircle } from "lucide-react";
import { BrandSocialLinks } from "@/components/common/SiteContact";
import { footerLinks } from "@/data/footerLinks";
import { usePrograms } from "@/lib/catalog";
import { useSiteSettings } from "@/lib/siteSettings";

export function Footer() {
  const location = useLocation();
  const { email } = useSiteSettings();
  const programs = usePrograms().body?.data ?? [];
  const programLinks = programs.length > 0
    ? [
        ...programs.slice(0, 5).map((program) => ({ label: program.name, path: `/programs/${program.slug}` })),
        { label: "Expert Mentorship", path: "/mentorship" },
      ]
    : footerLinks.programs;
  const sans = { fontFamily: "'Inter', Helvetica, Arial, sans-serif" } as const;

  // Helper function to check if link is active
  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <footer className="bg-[#0f0f10] border-t border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-20 xl:px-28 py-16 md:py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-8">
          {/* Col 1 - Identity */}
          <div className="lg:col-span-1">
            <div className="text-xs tracking-[0.25em] uppercase font-semibold text-white mb-5" style={sans}>
              Junior Dream
            </div>
            <div className="flex items-start gap-2 text-sm text-white/65 mb-1" style={sans}>
              <GraduationCap size={14} className="mt-0.5 flex-shrink-0" />
              <span className="leading-relaxed">
                Online learning for<br />
                students in Classes 6–12
              </span>
            </div>
          </div>

          {/* Col 2 - Quick Links */}
          <div>
            <div className="text-[10px] tracking-[0.35em] uppercase font-bold text-white mb-6" style={sans}>
              Quick Links
            </div>
            <ul className="space-y-3">
              {footerLinks.quick.map((item) => {
                const active = isActive(item.path);
                return (
                  <li key={item.label}>
                    <Link 
                      to={item.path} 
                      className="no-underline"
                      style={{
                        ...sans,
                        fontSize: "0.875rem",
                        color: active ? "#ffffff" : "rgba(255,255,255,0.65)",
                        fontWeight: active ? 600 : 400,
                        transition: "color 0.2s ease",
                        textDecoration: "none",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = "#ffffff";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = active ? "#ffffff" : "rgba(255,255,255,0.65)";
                      }}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Col 3 - Programs */}
          <div>
            <div className="text-[10px] tracking-[0.35em] uppercase font-bold text-white mb-6" style={sans}>
              Programs
            </div>
            <ul className="space-y-3">
              {programLinks.map((item) => {
                const active = isActive(item.path);
                return (
                  <li key={item.label}>
                    <Link 
                      to={item.path} 
                      className="no-underline"
                      style={{
                        ...sans,
                        fontSize: "0.875rem",
                        color: active ? "#ffffff" : "rgba(255,255,255,0.65)",
                        fontWeight: active ? 600 : 400,
                        transition: "color 0.2s ease",
                        textDecoration: "none",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = "#ffffff";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = active ? "#ffffff" : "rgba(255,255,255,0.65)";
                      }}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Col 4 - Legal and Connect */}
          <div>
            <div className="text-[10px] tracking-[0.35em] uppercase font-bold text-white mb-6" style={sans}>
              Legal
            </div>
            <ul className="space-y-3 mb-8">
              {footerLinks.legal.map((item) => {
                const active = isActive(item.path);
                return (
                  <li key={item.label}>
                    <Link 
                      to={item.path} 
                      className="no-underline"
                      style={{
                        ...sans,
                        fontSize: "0.875rem",
                        color: active ? "#ffffff" : "rgba(255,255,255,0.65)",
                        fontWeight: active ? 600 : 400,
                        transition: "color 0.2s ease",
                        textDecoration: "none",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = "#ffffff";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = active ? "#ffffff" : "rgba(255,255,255,0.65)";
                      }}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="text-[10px] tracking-[0.35em] uppercase font-bold text-white mb-3" style={sans}>
              Connect
            </div>
            {/* 44px tap targets around 20px icons (JD_UI_009) */}
            <div className="-ml-3 flex flex-wrap items-center">
              <BrandSocialLinks className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-200 hover:-translate-y-0.5 hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" />
              <a href={`mailto:${email}`} aria-label="Email" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
                <Mail size={20} />
              </a>
            </div>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-ai-counsellor"))}
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white hover:text-black"
            >
              <MessageCircle size={14} />
              Ask Junior Dream AI
            </button>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 md:mt-16 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <span className="text-[11px] text-white/50 tracking-wide" style={sans}>
            © 2026 Junior Dream Private Limited. All rights reserved.
          </span>
          <span className="text-[11px] text-white/40 tracking-wide" style={sans}>
            Empowering Young Minds
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;