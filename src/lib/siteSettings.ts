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

/**
 * Fallback profile URLs for the footer's social icons, used until the admin panel sets them.
 * TODO: replace with the official Junior Dream profile URLs.
 */
const DEFAULT_SOCIAL_URLS: Record<"instagram" | "youtube" | "facebook", string> = {
  instagram: "https://www.instagram.com/",
  youtube: "https://www.youtube.com/",
  facebook: "https://www.facebook.com/",
};

const isWebUrl =(url: unknown): url is string => typeof url === "string" && /^https?:\/\//i.test(url);

export function toSocialLinks(links: ApiSocialLinks | undefined): SocialLink[] {
  if (!links) return [];
  const list = Array.isArray(links) ? links : Object.entries(links).map(([platform, url]) => ({ platform, url }));
  return list.filter((link) => isWebUrl(link.url));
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
    /** Instagram, YouTube, WhatsApp, Facebook — admin-panel URL when set, otherwise a fallback. */
    brandSocialLinks: {
      instagram: findSocial("instagram") ?? DEFAULT_SOCIAL_URLS.instagram,
      youtube: findSocial("youtube") ?? DEFAULT_SOCIAL_URLS.youtube,
      whatsapp: findSocial("whatsapp") ?? `https://wa.me/${whatsappDigits}`,
      facebook: findSocial("facebook") ?? DEFAULT_SOCIAL_URLS.facebook,
    },
    address: settings?.address?.trim() || null,
    mapsUrl: isWebUrl(mapsUrl) ? mapsUrl : null,
  };
}
