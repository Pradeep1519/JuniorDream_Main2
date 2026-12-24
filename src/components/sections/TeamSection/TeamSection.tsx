import { Container } from "@/components/common/Container";
import { SocialLinks } from "@/components/common/SiteContact";
import { useApi } from "@/lib/api";
import { toSocialLinks } from "@/lib/siteSettings";
import type { ApiSocialLinks } from "@/lib/siteSettings";

interface TeamMember {
  id: number;
  full_name: string;
  profile_photo_url: string;
  social_links: ApiSocialLinks;
  short_description: string;
  organization: string;
}

/** Stays hidden until team members for this site have been added in the admin panel. */
export function TeamSection({ audience }: { audience: "academic" | "professional" }) {
  const members = useApi<{ data: TeamMember[] }>(`/team?audience=${audience}`).body?.data ?? [];
  if (members.length === 0) return null;

  return (
    <section aria-labelledby="team-heading" className="border-t border-black/10 bg-white py-14 md:py-20">
      <Container>
        <p className="m-0 text-[0.66rem] font-medium uppercase tracking-[0.22em] text-black/60">Our team</p>
        <h2 id="team-heading" className="mt-4 text-3xl font-light leading-tight text-black sm:text-4xl" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
          The people behind Junior Dream.
        </h2>
        <ul className="mt-9 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {members.map((member) => {
            const links = toSocialLinks(member.social_links);
            return (
              <li key={member.id} className="overflow-hidden rounded-[22px] border border-black/10 bg-white">
                <div className="relative aspect-[4/5] overflow-hidden bg-[#F1F0EC]">
                  <div className="absolute inset-0 grid place-items-center text-5xl font-light text-black/25" aria-hidden="true">{member.full_name.trim().charAt(0).toUpperCase()}</div>
                  <img src={member.profile_photo_url} alt={member.full_name} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} className="relative h-full w-full object-cover" />
                </div>
                <div className="p-5">
                  <h3 className="m-0 text-xl font-medium text-black">{member.full_name}</h3>
                  <p className="mt-1 text-sm text-black/55">{member.organization}</p>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-black/65">{member.short_description}</p>
                  {links.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-4 border-t border-black/10 pt-4">
                      <SocialLinks links={links} size={16} className="text-black/45 transition-colors hover:text-black" />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
