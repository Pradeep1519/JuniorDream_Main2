import { useApi } from "@/lib/api";

export interface SocialLink {
  platform: string;
  url: string;
}

export type ApiSocialLinks = SocialLink[] | Record<string, string> | null;

interface WebsiteSettingsResponse {
  data: {
    logo_url: string | null;
    contact_phone: string | null;
    emails: Array<string | { email: string }>;
    social_links: ApiSocialLinks;
    address: string | null;
    maps_url: string | null;
  };
}

export const DEFAULT_LOGO = "/assets/images/logos/logo-256.webp";
const DEFAULT_EMAIL = "info@juniordream.com";
const DEFAULT_PHONE = "+91 84487 77696";

const DEFAULT_INSTAGRAM = "https://www.instagram.com/juniordream_pvt_ltd/";
/** Shown on the contact pages until the full office address is set in the admin panel. */
export const DEFAULT_LOCATION = "Gurugram, Haryana, India";

/** True for links such as https://www.youtube.com/ that open the platform's homepage instead of a profile. */
function isPlatformHomepage(url: string) {
  try {
    const { pathname, search } = new URL(url);
    return pathname === "/" && !search && /(^|\/\/|\.)(instagram|youtube|facebook|linkedin|twitter|x)\.com/i.test(url);
  } catch {
    return true;
  }
}

const isWebUrl = (url: unknown): url is string => typeof url === "string" && /^https?:\/\//i.test(url);

export function toSocialLinks(links: ApiSocialLinks | undefined): SocialLink[] {
  if (!links) return [];
  const list = Array.isArray(links) ? links : Object.entries(links).map(([platform, url]) => ({ platform, url }));
  return list.filter((link) => isWebUrl(link.url) && !isPlatformHomepage(link.url));
}

/** Contact details from the admin panel. Anything left blank there, or an unreachable API, uses the defaults above. */
export function useSiteSettings() {
  const settings = useApi<WebsiteSettingsResponse>("/website-settings").body?.data;
  const emails = (settings?.emails ?? [])
    .map((entry) => (typeof entry === "string" ? entry : entry.email))
    .filter(Boolean);
  const phone = settings?.contact_phone?.trim() || DEFAULT_PHONE;
  const mapsUrl = settings?.maps_url;
  const socialLinks = toSocialLinks(settings?.social_links);
  const findSocial = (name: string) =>
    socialLinks.find((link) => link.platform.trim().toLowerCase().includes(name))?.url;
  const whatsappDigits = phone.replace(/\D/g, "");

  return {
    logoUrl: settings?.logo_url || DEFAULT_LOGO,
    emails: emails.length > 0 ? emails : [DEFAULT_EMAIL],
    email: emails[0] ?? DEFAULT_EMAIL,
    phone,
    phoneHref: `tel:${phone.replace(/[^\d+]/g, "")}`,
    socialLinks,
    /** Admin-panel URLs. A platform with no profile URL is null, and its icon is hidden. */
    brandSocialLinks: {
      instagram: findSocial("instagram") ?? DEFAULT_INSTAGRAM,
      youtube: findSocial("youtube") ?? null,
      whatsapp: findSocial("whatsapp") ?? `https://wa.me/${whatsappDigits}`,
      facebook: findSocial("facebook") ?? null,
    },
    address: settings?.address?.trim() || null,
    mapsUrl: isWebUrl(mapsUrl) ? mapsUrl : null,
  };
}
