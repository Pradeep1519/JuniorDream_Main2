import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { sendSignInLinkToEmail } from "firebase/auth";
import { ArrowRight, X } from "lucide-react";
import { auth } from "@/lib/firebase";
import { startTest, type TestProfile } from "@/lib/testSeries";
import { getIndianMobileError, normalizeIndianMobile } from "@/lib/indianMobile";
import { getEmailError, getNameError, getTextError, verifyEmailDomain } from "@/lib/validation";
import "@/styles/test-series.css";

const PENDING_EMAIL_KEY = "jd-test-series-email";
const PENDING_PROFILE_KEY = "jd-test-series-profile";
const PENDING_CREATED_KEY = "jd-test-series-created";

interface AssessmentEntryModalProps {
  courseId: string;
  courseTitle: string;
  onClose: () => void;
}

const emptyProfile = (): TestProfile => ({
  fullName: "",
  email: "",
  whatsappNumber: "",
  college: "",
  year: "",
});

export function AssessmentEntryModal({ courseId, courseTitle, onClose }: AssessmentEntryModalProps) {
  const [profile, setProfile] = useState<TestProfile>(() => ({
    ...emptyProfile(),
    email: auth.currentUser?.email ?? "",
  }));
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const update = (key: keyof TestProfile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value }));
  };

  const startVerifiedAssessment = async (verifiedProfile: TestProfile) => {
    const session = await startTest(courseId, verifiedProfile);
    window.location.assign(`/test-workspace?attemptId=${encodeURIComponent(session.attemptId)}`);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!consent) {
      setError("Please agree to the use of your details to create and manage your assessment.");
      return;
    }
    const cleaned: TestProfile = {
      ...profile,
      fullName: profile.fullName.trim(),
      email: profile.email.trim().toLowerCase(),
      whatsappNumber: `+91${normalizeIndianMobile(profile.whatsappNumber)}`,
      college: profile.college.trim(),
    };
    const currentUser = auth.currentUser;
    const emailAlreadyVerified = Boolean(currentUser?.emailVerified) && currentUser?.email?.toLowerCase() === cleaned.email;
    const fieldError = getNameError(profile.fullName)
      || (emailAlreadyVerified ? "" : getEmailError(profile.email))
      || getIndianMobileError(profile.whatsappNumber)
      || getTextError(profile.college, "Please enter your college name.")
      || (cleaned.year ? "" : "Please select your year of study.");
    if (fieldError) {
      setError(fieldError);
      return;
    }
    setBusy(true);
    try {
      if (!emailAlreadyVerified && !await verifyEmailDomain(cleaned.email)) {
        setError(getEmailError(cleaned.email));
        return;
      }
      if (emailAlreadyVerified) {
        await startVerifiedAssessment(cleaned);
        return;
      }
      const callbackUrl = new URL("/test-workspace", window.location.origin);
      callbackUrl.searchParams.set("courseId", courseId);
      localStorage.setItem(PENDING_EMAIL_KEY, cleaned.email);
      localStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(cleaned));
      localStorage.setItem(PENDING_CREATED_KEY, String(Date.now()));
      await sendSignInLinkToEmail(auth, cleaned.email, {
        url: callbackUrl.toString(),
        handleCodeInApp: true,
      });
      setSent(true);
    } catch (submitError) {
      const activeAttempt = submitError instanceof Error
        ? submitError.message.match(/active assessment \(([^)]+)\)/i)?.[1]
        : undefined;
      if (activeAttempt) {
        window.location.assign(`/test-workspace?attemptId=${encodeURIComponent(activeAttempt)}`);
        return;
      }
      setError(submitError instanceof Error ? submitError.message : "We couldn't start the assessment. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="jd-assessment-overlay" />
      <DialogPrimitive.Content className="jd-assessment-modal">
        <DialogPrimitive.Close className="jd-assessment-close" type="button" aria-label="Close">
          <X size={19} aria-hidden="true" />
        </DialogPrimitive.Close>
        {sent ? (
          <div className="jd-assessment-success">
            <span className="jd-assessment-mark" aria-hidden="true">✓</span>
            <p className="jd-assessment-eyebrow">One secure step</p>
            <DialogPrimitive.Title id="jd-assessment-title" className="jd-assessment-dialog-title">Check your inbox</DialogPrimitive.Title>
            <DialogPrimitive.Description asChild>
              <p className="jd-assessment-description">We sent a sign-in link to <strong>{profile.email}</strong>. Open it on this device to verify your email and start the {courseTitle} assessment.</p>
            </DialogPrimitive.Description>
            <button type="button" className="jd-assessment-secondary" onClick={() => { setSent(false); setError(""); }}>
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <p className="jd-assessment-eyebrow">Free course assessment</p>
            <DialogPrimitive.Title id="jd-assessment-title" className="jd-assessment-dialog-title">Your 20-minute assessment starts here.</DialogPrimitive.Title>
            <DialogPrimitive.Description asChild>
              <p className="jd-assessment-intro">Share your details to create your student profile. We’ll verify your email with a secure sign-in link before opening the test.</p>
            </DialogPrimitive.Description>
            <form onSubmit={handleSubmit} noValidate>
              <div className="jd-assessment-fields">
                <label>Full name
                  <input autoComplete="name" required maxLength={100} value={profile.fullName} onChange={(event) => update("fullName", event.target.value)} />
                </label>
                <label>Email address
                  <input type="email" autoComplete="email" required maxLength={254} disabled={!!auth.currentUser?.emailVerified} value={profile.email} onChange={(event) => update("email", event.target.value)} />
                </label>
                <label>WhatsApp number
                  <div className="jd-phone-input"><span>+91</span><input type="tel" inputMode="numeric" autoComplete="tel-national" required maxLength={18} placeholder="98765 43210" value={profile.whatsappNumber} onChange={(event) => update("whatsappNumber", normalizeIndianMobile(event.target.value))} /></div>
                </label>
                <label>College name
                  <input autoComplete="organization" required maxLength={150} value={profile.college} onChange={(event) => update("college", event.target.value)} />
                </label>
                <label className="jd-assessment-year">Year of study
                  <select required value={profile.year} onChange={(event) => update("year", event.target.value)}>
                    <option value="">Select year</option>
                    {["1st year", "2nd year", "3rd year", "4th year", "Final year", "Postgraduate", "Other"].map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
              </div>
              <label className="jd-assessment-consent">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                <span>I agree that Junior Dream may securely use my details to create my assessment profile and contact me about this assessment.</span>
              </label>
              {error && <p className="jd-assessment-error" role="alert">{error}</p>}
              <button type="submit" disabled={busy} className="jd-assessment-primary">
                {busy ? "Please wait…" : "Continue to assessment"}
                {!busy && <ArrowRight size={16} aria-hidden="true" />}
              </button>
              <p className="jd-assessment-privacy">Your answers and score are private to your account. Email verification helps protect your assessment history.</p>
            </form>
          </>
        )}
      </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
