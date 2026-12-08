// Accepts 98765…, 098765…, +91 98765… and 0091 98765…. Numbers that begin with 91 may hold up to 12
// digits while being typed, so a country code is stripped instead of becoming part of the number.
export function normalizeIndianMobile(value: string) {
  const digits = value.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.startsWith("91")) return digits.length >= 12 ? digits.slice(2, 12) : digits;
  return digits.slice(0, 10);
}

const sequences = ["01234567890123456789", "98765432109876543210"];

export function getIndianMobileError(value: string) {
  const mobile = normalizeIndianMobile(value);
  if (!mobile) return "Please enter your mobile number.";
  if (!/^[6-9]\d{9}$/.test(mobile)) return "Enter a valid 10-digit mobile number starting with 6-9.";
  const fake = /(\d)\1{6,}/.test(mobile)
    || /^(\d{2})\1{4}$/.test(mobile)
    || /^(\d{5})\1$/.test(mobile)
    || sequences.some((sequence) => sequence.includes(mobile));
  return fake ? "This doesn't look like a real mobile number. Please check it." : "";
}

export function isValidIndianMobile(value: string) {
  return !getIndianMobileError(value);
}
