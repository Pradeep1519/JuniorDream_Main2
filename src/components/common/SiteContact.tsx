import type { CSSProperties } from "react";
import { Globe, Linkedin, Mail, MapPin, Phone, Twitter } from "lucide-react";
import { DEFAULT_LOCATION, DEFAULT_LOGO, useSiteSettings } from "@/lib/siteSettings";
import type { SocialLink } from "@/lib/siteSettings";
import { BRAND_LABELS, BRAND_PLATFORMS, BrandIcon, isBrandPlatform } from "./BrandIcons";

const socialIcons: Record<string, typeof Globe> = {
  linkedin: Linkedin,
  twitter: Twitter,
  x: Twitter,
};

/** Instagram, YouTube, WhatsApp and Facebook in their official brand colours. */
export function BrandSocialLinks({ className, size = 20 }: { className?: string; size?: number }) {
  const { brandSocialLinks } = useSiteSettings();
  return (
    <>
      {BRAND_PLATFORMS.filter((platform) => brandSocialLinks[platform]).map((platform) => (
        <a
          key={platform}
          href={brandSocialLinks[platform] ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={BRAND_LABELS[platform]}
          title={BRAND_LABELS[platform]}
          className={className}
        >
          <BrandIcon platform={platform} size={size} colored />
        </a>
      ))}
    </>
  );
}

export function SocialLinks({ links, className, size = 15 }: { links: SocialLink[]; className?: string; size?: number }) {
  return (
    <>
      {links.map(({ platform, url }) => {
        const key = platform.trim().toLowerCase();
        const Icon = socialIcons[key] ?? Globe;
        return (
          <a key={`${platform}-${url}`} href={url} target="_blank" rel="noopener noreferrer" aria-label={platform} className={className}>
            {isBrandPlatform(key) ? <BrandIcon platform={key} size={size} /> : <Icon size={size} aria-hidden="true" />}
          </a>
        );
      })}
    </>
  );
}

export function SiteLogo({ alt, className, style }: { alt: string; className?: string; style?: CSSProperties }) {
  const { logoUrl } = useSiteSettings();
  return (
    <img
      key={logoUrl}
      src={logoUrl}
      alt={alt}
      className={className}
      style={style}
      onError={(event) => {
        if (!event.currentTarget.src.endsWith(DEFAULT_LOGO)) event.currentTarget.src = DEFAULT_LOGO;
      }}
    />
  );
}

export function SupportEmail() {
  const { email } = useSiteSettings();
  return <a href={`mailto:${email}`} style={{ color: "#000", fontWeight: 500 }}>{email}</a>;
}

export function SupportPhone() {
  return <>{useSiteSettings().phone}</>;
}

const rowClass = "flex items-start gap-4 py-5 text-black no-underline hover:bg-black/[0.025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-black";
const iconClass = "mt-0.5 shrink-0 text-black/50";
const labelClass = "block text-xs uppercase tracking-[0.12em] text-black/60";

export function ContactMethods() {
  const { emails, phone, phoneHref, address, mapsUrl, socialLinks } = useSiteSettings();
  const place = (
    <>
      <MapPin size={18} className={iconClass} aria-hidden="true" />
      <span>
        <span className={labelClass}>{address ? "Visit us" : "Head office"}</span>
        <span className="mt-1 block whitespace-pre-line text-sm leading-6">{address ?? DEFAULT_LOCATION}</span>
        {mapsUrl && <span className="mt-1 block text-sm underline underline-offset-4">Open in Maps</span>}
      </span>
    </>
  );

  return (
    <div className="mt-5 divide-y divide-black/10 border-y border-black/10">
      {emails.map((email) => (
        <a key={email} href={`mailto:${email}`} className={rowClass}>
          <Mail size={18} className={iconClass} aria-hidden="true" />
          <span><span className={labelClass}>Email us</span><span className="mt-1 block break-all text-sm">{email}</span></span>
        </a>
      ))}
      <a href={phoneHref} className={rowClass}>
        <Phone size={18} className={iconClass} aria-hidden="true" />
        <span><span className={labelClass}>Call us</span><span className="mt-1 block text-sm">{phone}</span></span>
      </a>
      {mapsUrl
        ? <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={rowClass}>{place}</a>
        : <div className="flex items-start gap-4 py-5">{place}</div>}
      {socialLinks.length > 0 && (
        <div className="flex flex-wrap items-center gap-5 py-5">
          <SocialLinks links={socialLinks} size={18} className="text-black/50 transition-colors hover:text-black" />
        </div>
      )}
    </div>
  );
}
