import { apiPost } from "@/lib/api";
import { withSubmitTimeout } from "@/lib/validation";

export type ContactAudience = "academic" | "professional";
export type ContactUserType = "student" | "parent" | "other";
export type ContactInterest = "engineering" | "academic_courses" | "mentorship" | "admissions" | "general";

export interface ContactSubmissionInput {
  name: string;
  email: string;
  mobile: string;
  userType: ContactUserType;
  classLevel: string;
  interestedIn: ContactInterest;
  message: string;
}

// Forms only call this after the visitor has ticked the consent box, so consent is always true here.
export async function saveContactSubmission(audience: ContactAudience, input: ContactSubmissionInput): Promise<void> {
  const response = await withSubmitTimeout(apiPost("/enquiries", {
    audience,
    name: input.name,
    email: input.email,
    phone: input.mobile,
    user_type: input.userType,
    class_level: input.classLevel || null,
    interested_in: input.interestedIn,
    message: input.message,
    consent_given: true,
  }));

  // fetch resolves for 422 and 429 too. Only 201 means the enquiry was saved.
  if (response.status !== 201) {
    throw new Error(`Enquiry was not saved (status ${response.status}).`);
  }
}
