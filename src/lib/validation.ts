// Shared validation for every public form. Each getter returns "" when valid, else a message to show.

const EMAIL_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9._%+-]*[A-Za-z0-9_+-])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

const knownDomains = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.in", "yahoo.co.in", "yahoo.co.uk", "ymail.com", "rocketmail.com",
  "hotmail.com", "hotmail.co.uk", "outlook.com", "outlook.in", "live.com", "live.in", "msn.com",
  "icloud.com", "me.com", "mac.com", "rediffmail.com", "rediff.com", "proton.me", "protonmail.com", "zoho.com", "zohomail.in",
  "aol.com", "mail.com", "email.com", "gmx.com",
]);

// Provider name -> domain suggested for a misspelling of it.
const providers: Record<string, string> = {
  gmail: "gmail.com",
  yahoo: "yahoo.com",
  hotmail: "hotmail.com",
  outlook: "outlook.com",
  icloud: "icloud.com",
  rediffmail: "rediffmail.com",
};
// Providers that only ever use one domain, so gmail.co or gmail.in is always a mistake.
const singleDomainProviders = new Set(["gmail", "icloud", "rediffmail"]);
// Misspellings two edits away; a blanket two-edit rule would reject real company domains.
const extraTypos: Record<string, string> = { gami: "gmail.com", gmali: "gmail.com", gmaii: "gmail.com", gamli: "gmail.com", gnail: "gmail.com", gmaill: "gmail.com", hotmial: "hotmail.com", yhaoo: "yahoo.com" };
// One edit from a provider but genuine names in their own right.
const genuineNames = new Set(["mail", "email", "ymail"]);

const disposableDomains = new Set([
  "mailinator.com", "yopmail.com", "guerrillamail.com", "10minutemail.com", "tempmail.com", "temp-mail.org", "trashmail.com",
  "sharklasers.com", "getnada.com", "maildrop.cc", "dispostable.com", "fakeinbox.com", "throwawaymail.com", "mohmal.com",
  "test.com", "example.com", "example.org", "example.net",
]);

function editDistance(a: string, b: string) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

function suggestDomain(domain: string) {
  if (knownDomains.has(domain)) return "";
  const labels = domain.split(".");
  if (labels.length > 3) return "";
  const name = labels[0];
  const tld = labels.slice(1).join(".");
  if (genuineNames.has(name)) return "";
  if (extraTypos[name]) return extraTypos[name];
  for (const [provider, suggestion] of Object.entries(providers)) {
    if (name === provider) {
      const brokenTld = ["co", "con", "cm", "om", "cmo", "comm", "vom", "xom", "c", "coom"].includes(tld);
      return brokenTld || singleDomainProviders.has(provider) ? suggestion : "";
    }
    if (editDistance(name, provider) === 1) return suggestion;
  }
  return "";
}

const domainOf = (email: string) => email.trim().toLowerCase().split("@")[1] ?? "";
const undeliverableDomains = new Set<string>();

/** Format only. Use for login and password reset, where an existing account must never be locked out. */
export function getEmailFormatError(value: string) {
  const email = value.trim();
  if (!email) return "Please enter your email address.";
  if (email.length > 254 || email.includes("..") || !EMAIL_PATTERN.test(email)) return "Please enter a valid email address, like name@gmail.com.";
  return "";
}

/** Full check for any form that collects a new email address. */
export function getEmailError(value: string) {
  const formatError = getEmailFormatError(value);
  if (formatError) return formatError;
  const [local] = value.trim().toLowerCase().split("@");
  const domain = domainOf(value);
  const suggestion = suggestDomain(domain);
  if (suggestion) return `"${domain}" looks misspelled. Did you mean ${local}@${suggestion}?`;
  if (disposableDomains.has(domain)) return "Please use your real email address. Temporary or sample emails are not accepted.";
  if (undeliverableDomains.has(domain)) return `"${domain}" cannot receive email. Please check the part after @.`;
  if (domain === "gmail.com") {
    const account = local.split("+")[0].replace(/\./g, "");
    if (!/^[a-z0-9]{6,30}$/.test(account)) return "This is not a valid Gmail address. Please check the part before @.";
  }
  return "";
}

/**
 * Asks public DNS whether the email's domain can receive mail. Only the domain is sent, never the address.
 * Returns false only on a definite "no"; a slow or blocked lookup never stops someone from submitting.
 * After a false result, getEmailError() reports the domain as undeliverable.
 */
export async function verifyEmailDomain(value: string) {
  const domain = domainOf(value);
  if (!domain || knownDomains.has(domain)) return true;
  if (undeliverableDomains.has(domain)) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  const lookup = async (type: "MX" | "A") => {
    const response = await fetch(`${import.meta.env.VITE_DNS_LOOKUP_URL}?name=${encodeURIComponent(domain)}&type=${type}`, { signal: controller.signal });
    if (!response.ok) throw new Error("DNS lookup failed");
    return await response.json() as { Status: number; Answer?: Array<{ type: number; data: string }> };
  };
  try {
    const mx = await lookup("MX");
    let deliverable = true;
    if (mx.Status === 3) {
      deliverable = false;
    } else if (mx.Status === 0) {
      const records = (mx.Answer ?? []).filter((answer) => answer.type === 15);
      if (records.length > 0) {
        deliverable = records.some((record) => !/^\d+\s+\.$/.test(record.data));
      } else {
        const a = await lookup("A");
        deliverable = a.Status !== 0 || (a.Answer ?? []).some((answer) => answer.type === 1);
      }
    }
    if (!deliverable) undeliverableDomains.add(domain);
    return deliverable;
  } catch {
    return true;
  } finally {
    clearTimeout(timer);
  }
}

const junkWords = new Set(["test", "testing", "asdf", "asdfgh", "qwerty", "abc", "abcd", "xyz", "xxx", "demo", "dummy", "fake", "none", "null", "na", "name"]);

function isJunk(value: string) {
  return /(\p{L})\1{3,}/iu.test(value) || junkWords.has(value.toLowerCase());
}

export function getNameError(value: string, label = "your full name") {
  const name = value.trim();
  if (name.length < 2) return `Please enter ${label}.`;
  if (name.length > 100) return "Please keep the name under 100 characters.";
  if (!/^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u.test(name)) return "A name can only contain letters and spaces.";
  if ((name.match(/\p{L}/gu) ?? []).length < 2 || isJunk(name)) return "Please enter a real name.";
  return "";
}

/** For new passwords only. Never use it at login, where an older password must keep working. */
export function getNewPasswordError(value: string) {
  if (value.length < 8) return "Use at least 8 characters for your password.";
  if (!/\p{L}/u.test(value) || !/\d/.test(value)) return "Use both letters and numbers in your password.";
  if (new Set(value.toLowerCase()).size < 4) return "This password is too easy to guess. Use a wider mix of characters.";
  return "";
}

/** Short free text such as a city, college, degree or address. */
export function getTextError(value: string, message: string, { min = 2, max = 150 } = {}) {
  const text = value.trim();
  if (text.length < min || (text.match(/\p{L}/gu) ?? []).length < 2) return message;
  if (text.length > max) return `Please keep this under ${max} characters.`;
  return /(\p{L})\1{3,}/iu.test(text) ? message : "";
}

export function getMessageError(value: string) {
  const text = value.trim();
  if (text.length < 10 || text.length > 2000) return "Your message must be between 10 and 2,000 characters.";
  if (text.split(/\s+/).length < 2 || (text.match(/\p{L}/gu) ?? []).length < 6 || /(.)\1{6,}/u.test(text)) return "Please write a clear message so we can help you.";
  return "";
}

/** Date of birth for a Class 6-12 student, as yyyy-mm-dd. */
export function getStudentDobError(value: string, now = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return "Please enter the student's date of birth.";
  const [year, month, day] = match.slice(1).map(Number);
  let age = now.getFullYear() - year;
  if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) age -= 1;
  if (age < 8 || age > 25) return "Please check the date of birth. The student should be between 8 and 25 years old.";
  return "";
}

/** Moves the user to the first field with an error, once React has rendered the messages. */
export function focusFirstInvalid(root: ParentNode | null = document) {
  window.setTimeout(() => {
    const field = root?.querySelector<HTMLElement>('input[aria-invalid="true"], select[aria-invalid="true"], textarea[aria-invalid="true"]');
    field?.focus();
    field?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, 0);
}

/** Firestore writes wait forever while offline; this turns that into an error the form can show. */
export function withSubmitTimeout<T>(work: Promise<T>, milliseconds = 20000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(Object.assign(new Error("The connection timed out. Please check your internet and try again."), { code: "unavailable" })), milliseconds);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}
