import { randomInt, randomUUID } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type DocumentData,
  type DocumentSnapshot,
} from "firebase-admin/firestore";
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { setGlobalOptions } from "firebase-functions/v2";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

initializeApp();
setGlobalOptions({ region: "asia-south1", maxInstances: 20 });

const QUESTION_COUNT = 20;
const DURATION_MS = 20 * 60 * 1000;
const PASS_SCORE = 16;
const DIFFICULTY_QUOTA = { basic: 6, intermediate: 8, hard: 6 } as const;
const COURSE_TITLES: Record<string, string> = {
  "data-science-analytics": "Data Science & Analytics",
  "ai-machine-learning": "AI & Machine Learning",
  "generative-ai-agents": "Generative AI & Agents",
  "full-stack-web-development": "Full Stack Web Development",
  "cloud-engineering": "Cloud Engineering",
  "dotnet-azure": ".NET & Azure",
  "software-engineering": "Software Engineering",
  "qa-automation-testing": "QA Automation & Testing",
};
const db = getFirestore();

type Difficulty = keyof typeof DIFFICULTY_QUOTA;

interface Question {
  question_id: string;
  course_id: string;
  question_text: string;
  code_snippet?: string | null;
  options: string[];
  correct_option: number;
  difficulty_level: Difficulty;
}

interface PublicQuestion {
  question_id: string;
  course_id: string;
  question_text: string;
  code_snippet: string | null;
  options: string[];
  difficulty_level: Difficulty;
}

interface TestProfile {
  fullName: string;
  email: string;
  whatsappNumber: string;
  college: string;
  year: string;
}

function requireVerifiedUser(request: CallableRequest<unknown>) {
  const uid = request.auth?.uid;
  const email = request.auth?.token.email;
  const emailVerified = request.auth?.token.email_verified === true;
  if (!uid || typeof email !== "string" || !emailVerified) {
    throw new HttpsError("unauthenticated", "Verify your email address before starting a test.");
  }
  return { uid, email: email.toLowerCase() };
}

function cleanText(value: unknown, fieldName: string, maxLength: number) {
  if (typeof value !== "string") {
    throw new HttpsError("invalid-argument", `${fieldName} is required.`);
  }
  const clean = value.trim();
  if (clean.length < 2 || clean.length > maxLength || /[\u0000-\u001f\u007f]/.test(clean)) {
    throw new HttpsError("invalid-argument", `${fieldName} is invalid.`);
  }
  return clean;
}

function validateProfile(value: unknown, verifiedEmail: string): TestProfile {
  if (!value || typeof value !== "object") {
    throw new HttpsError("invalid-argument", "Student details are required.");
  }
  const profile = value as Record<string, unknown>;
  const email = typeof profile.email === "string" ? profile.email.trim().toLowerCase() : "";
  if (email !== verifiedEmail) {
    throw new HttpsError("permission-denied", "The profile email must match the verified account.");
  }
  const whatsappNumber = typeof profile.whatsappNumber === "string" ? profile.whatsappNumber : "";
  if (!/^\+91[6-9]\d{9}$/.test(whatsappNumber)) {
    throw new HttpsError("invalid-argument", "Enter a valid Indian WhatsApp number.");
  }
  const year = cleanText(profile.year, "Year of study", 30);
  if (!["1st year", "2nd year", "3rd year", "4th year", "Final year", "Postgraduate", "Other"].includes(year)) {
    throw new HttpsError("invalid-argument", "Choose a valid year of study.");
  }
  return {
    fullName: cleanText(profile.fullName, "Full name", 100),
    email,
    whatsappNumber,
    college: cleanText(profile.college, "College name", 150),
    year,
  };
}

function publicQuestion(snapshot: DocumentSnapshot<DocumentData>): PublicQuestion {
  const question = snapshot.data() as Question;
  return {
    question_id: question.question_id,
    course_id: question.course_id,
    question_text: question.question_text,
    code_snippet: question.code_snippet ?? null,
    options: question.options,
    difficulty_level: question.difficulty_level,
  };
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildSession(attemptId: string, attempt: DocumentData, questionDocs: DocumentSnapshot<DocumentData>[]) {
  const selectedIds = attempt.selected_question_ids as string[];
  const byId = new Map(questionDocs.map((doc) => [doc.id, doc]));
  const questions = selectedIds.map((id) => {
    const doc = byId.get(id);
    if (!doc) throw new HttpsError("data-loss", "A test question is no longer available.");
    return publicQuestion(doc);
  });
  return {
    attemptId,
    courseId: attempt.course_id as string,
    courseTitle: COURSE_TITLES[attempt.course_id as string] ?? String(attempt.course_id),
    questions,
    expiresAt: (attempt.expires_at as Timestamp).toMillis(),
  };
}

export const startTest = onCall(async (request) => {
  const { uid, email } = requireVerifiedUser(request);
  const courseId = typeof request.data?.courseId === "string" ? request.data.courseId : "";
  if (!Object.hasOwn(COURSE_TITLES, courseId)) {
    throw new HttpsError("invalid-argument", "Choose a supported professional course.");
  }
  const profile = validateProfile(request.data?.profile, email);
  const userRef = db.collection("test_users").doc(uid);
  const activeRef = userRef.collection("state").doc("active");
  const attemptedCollection = userRef.collection("attempted_questions");
  const attemptedQuery = attemptedCollection.where("course_id", "==", courseId);
  const questionQuery = db.collection("questions").where("course_id", "==", courseId);

  await db.runTransaction(async (transaction) => {
    const profileSnap = await transaction.get(userRef);
    transaction.set(userRef, {
      user_id: uid,
      name: profile.fullName,
      email,
      whatsapp_number: profile.whatsappNumber,
      college: profile.college,
      year: profile.year,
      account_created_at: profileSnap.get("account_created_at") ?? FieldValue.serverTimestamp(),
      updated_at: FieldValue.serverTimestamp(),
    }, { merge: true });
    transaction.set(db.collection("users").doc(uid), {
      testProfile: {
        name: profile.fullName,
        email,
        whatsappNumber: profile.whatsappNumber,
        college: profile.college,
        year: profile.year,
        updatedAt: FieldValue.serverTimestamp(),
      },
    }, { merge: true });
  });

  const session = await db.runTransaction(async (transaction) => {
    const [activeSnap, questionSnap, attemptedSnap] = await Promise.all([
      transaction.get(activeRef),
      transaction.get(questionQuery),
      transaction.get(attemptedQuery),
    ]);
    if (activeSnap.exists) {
      const existingAttemptId = activeSnap.get("attempt_id") as string;
      throw new HttpsError("already-exists", `Resume your active assessment (${existingAttemptId}).`);
    }

    const attemptedIds = new Set(attemptedSnap.docs.map((doc) => doc.id));
    const pool = questionSnap.docs
      .filter((doc) => {
        const question = doc.data() as Question;
        return !attemptedIds.has(doc.id)
          && question.question_id === doc.id
          && question.course_id === courseId
          && Array.isArray(question.options)
          && question.options.length === 4
          && question.options.every((option) => typeof option === "string")
          && Number.isInteger(question.correct_option)
          && question.correct_option >= 0
          && question.correct_option < 4
          && typeof question.question_text === "string"
          && question.question_text.length > 0
          && ["basic", "intermediate", "hard"].includes(question.difficulty_level);
      })
      .map((doc) => ({ doc, question: doc.data() as Question }));

    const selected: typeof pool = [];
    for (const difficulty of Object.keys(DIFFICULTY_QUOTA) as Difficulty[]) {
      const candidates = shuffle(pool.filter((entry) => entry.question.difficulty_level === difficulty));
      const needed = DIFFICULTY_QUOTA[difficulty];
      if (candidates.length < needed) {
        throw new HttpsError(
          "failed-precondition",
          `Not enough unattempted ${difficulty} questions for this course. Please contact the course team.`,
        );
      }
      selected.push(...candidates.slice(0, needed));
    }
    const ordered = shuffle(selected);
    const attemptId = randomUUID();
    const now = Timestamp.now();
    const expiresAt = Timestamp.fromMillis(now.toMillis() + DURATION_MS);
    const attemptRef = db.collection("test_attempts").doc(attemptId);

    transaction.create(attemptRef, {
      attempt_id: attemptId,
      user_id: uid,
      course_id: courseId,
      selected_question_ids: ordered.map(({ doc }) => doc.id),
      score: null,
      passed: false,
      attempted_at: null,
      status: "in_progress",
      answers: {},
      started_at: now,
      expires_at: expiresAt,
    });
    transaction.create(activeRef, { attempt_id: attemptId, course_id: courseId, started_at: now });
    return {
      attemptId,
      courseId,
      courseTitle: COURSE_TITLES[courseId],
      questions: ordered.map(({ doc }) => publicQuestion(doc)),
      expiresAt: expiresAt.toMillis(),
    };
  });
  return session;
});

export const resumeTest = onCall(async (request) => {
  const { uid } = requireVerifiedUser(request);
  const attemptId = typeof request.data?.attemptId === "string" ? request.data.attemptId : "";
  if (!attemptId) throw new HttpsError("invalid-argument", "An assessment ID is required.");
  const attemptRef = db.collection("test_attempts").doc(attemptId);
  const attemptSnap = await attemptRef.get();
  if (!attemptSnap.exists || attemptSnap.get("user_id") !== uid) {
    throw new HttpsError("not-found", "Assessment not found.");
  }
  const attempt = attemptSnap.data()!;
  const questionIds = attempt.selected_question_ids as string[];
  const questionDocs = await db.getAll(...questionIds.map((id) => db.collection("questions").doc(id)));
  const allExist = questionDocs.every((doc) => doc.exists);
  if (!allExist) throw new HttpsError("data-loss", "A test question is no longer available.");
  if (attempt.status === "completed") {
    const completedAt = attempt.attempted_at as Timestamp | null;
    const completedUser = await db.collection("test_users").doc(uid).get();
    const certificatePdfBase64 = attempt.passed && attempt.certificate_serial
      ? (await makeCertificatePdf({
        name: completedUser.get("name") as string,
        courseTitle: COURSE_TITLES[attempt.course_id as string] ?? String(attempt.course_id),
        score: attempt.score as number,
        serial: attempt.certificate_serial as string,
        completedAt: completedAt?.toDate() ?? new Date(),
      })).toString("base64")
      : undefined;
    return {
      status: "completed",
      attemptId,
      courseTitle: COURSE_TITLES[attempt.course_id as string] ?? String(attempt.course_id),
      score: attempt.score as number,
      passed: attempt.passed as boolean,
      accuracy: Math.round(((attempt.score as number) / QUESTION_COUNT) * 100),
      difficultyBreakdown: attempt.difficulty_breakdown,
      certificateSerial: attempt.certificate_serial ?? null,
      completedAt: completedAt?.toMillis() ?? Date.now(),
      ...(certificatePdfBase64 ? { certificatePdfBase64 } : {}),
    };
  }
  if (attempt.status !== "in_progress") throw new HttpsError("failed-precondition", "This assessment is unavailable.");
  return {
    status: "in_progress",
    ...buildSession(attemptId, attempt, questionDocs),
    answers: attempt.answers ?? {},
    markedQuestionIds: attempt.marked_question_ids ?? [],
  };
});

export const saveTestProgress = onCall(async (request) => {
  const { uid } = requireVerifiedUser(request);
  const attemptId = typeof request.data?.attemptId === "string" ? request.data.attemptId : "";
  const rawAnswers = request.data?.answers;
  const rawMarks = request.data?.markedQuestionIds;
  if (!attemptId || !rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers) || !Array.isArray(rawMarks)) {
    throw new HttpsError("invalid-argument", "Assessment progress is invalid.");
  }
  const attemptRef = db.collection("test_attempts").doc(attemptId);
  await db.runTransaction(async (transaction) => {
    const attemptSnap = await transaction.get(attemptRef);
    if (!attemptSnap.exists || attemptSnap.get("user_id") !== uid) {
      throw new HttpsError("not-found", "Assessment not found.");
    }
    if (attemptSnap.get("status") !== "in_progress") {
      throw new HttpsError("failed-precondition", "This assessment has already been closed.");
    }
    const expiresAt = attemptSnap.get("expires_at") as Timestamp;
    if (Date.now() > expiresAt.toMillis()) {
      throw new HttpsError("deadline-exceeded", "The assessment submission window has expired.");
    }
    const selectedIds = attemptSnap.get("selected_question_ids") as string[];
    const answers = rawAnswers as Record<string, unknown>;
    const marks = rawMarks as unknown[];
    if (Object.entries(answers).some(([id, option]) => (
      !selectedIds.includes(id) || !Number.isInteger(option) || Number(option) < 0 || Number(option) > 3
    )) || marks.some((id) => typeof id !== "string" || !selectedIds.includes(id))) {
      throw new HttpsError("invalid-argument", "One or more saved answers are invalid.");
    }
    transaction.update(attemptRef, { answers, marked_question_ids: [...new Set(marks)] });
  });
  return { saved: true };
});

export const submitTest = onCall(async (request) => {
  const { uid } = requireVerifiedUser(request);
  const attemptId = typeof request.data?.attemptId === "string" ? request.data.attemptId : "";
  const rawAnswers = request.data?.answers;
  if (!attemptId || !rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) {
    throw new HttpsError("invalid-argument", "Assessment answers are required.");
  }
  const attemptRef = db.collection("test_attempts").doc(attemptId);
  const attemptSnap = await attemptRef.get();
  if (!attemptSnap.exists || attemptSnap.get("user_id") !== uid) {
    throw new HttpsError("not-found", "Assessment not found.");
  }
  const attempt = attemptSnap.data()!;
  const selectedIds = attempt.selected_question_ids as string[];
  const answerEntries = Object.entries(rawAnswers as Record<string, unknown>);
  if (answerEntries.some(([id, option]) => !selectedIds.includes(id) || !Number.isInteger(option) || Number(option) < 0 || Number(option) > 3)) {
    throw new HttpsError("invalid-argument", "One or more submitted answers are invalid.");
  }
  const questionDocs = await db.getAll(...selectedIds.map((id) => db.collection("questions").doc(id)));
  if (questionDocs.length !== QUESTION_COUNT || questionDocs.some((doc) => !doc.exists)) {
    throw new HttpsError("data-loss", "The assessment question set is incomplete.");
  }
  const answerMap = rawAnswers as Record<string, number>;
  const activeRef = db.collection("test_users").doc(uid).collection("state").doc("active");
  const attemptedRef = db.collection("test_users").doc(uid).collection("attempted_questions");
  const completedAt = Timestamp.now();
  const finalResult = await db.runTransaction(async (transaction) => {
    const freshAttempt = await transaction.get(attemptRef);
    if (!freshAttempt.exists || freshAttempt.get("user_id") !== uid) {
      throw new HttpsError("not-found", "Assessment not found.");
    }
    if (freshAttempt.get("status") === "completed") {
      const data = freshAttempt.data()!;
      return {
        score: data.score as number,
        passed: data.passed as boolean,
        difficultyBreakdown: data.difficulty_breakdown as typeof difficultyBreakdown,
        certificateSerial: (data.certificate_serial as string | null) ?? null,
        completedAt: (data.attempted_at as Timestamp).toMillis(),
        courseId: data.course_id as string,
      };
    }
    if (freshAttempt.get("status") !== "in_progress") {
      throw new HttpsError("failed-precondition", "This assessment has already been closed.");
    }
    const expiry = freshAttempt.get("expires_at") as Timestamp;
    const finalAnswers = Date.now() > expiry.toMillis()
      ? freshAttempt.get("answers") as Record<string, number> ?? {}
      : answerMap;
    let score = 0;
    const difficultyBreakdown: Record<Difficulty, { correct: number; total: number }> = {
      basic: { correct: 0, total: 0 },
      intermediate: { correct: 0, total: 0 },
      hard: { correct: 0, total: 0 },
    };
    for (const questionDoc of questionDocs) {
      const question = questionDoc.data() as Question;
      const bucket = difficultyBreakdown[question.difficulty_level];
      bucket.total += 1;
      if (finalAnswers[question.question_id] === question.correct_option) {
        score += 1;
        bucket.correct += 1;
      }
    }
    const passed = score >= PASS_SCORE;
    const certificateSerial = passed ? `JD-TS-${new Date().getUTCFullYear()}-${randomUUID().toUpperCase()}` : null;
    transaction.update(attemptRef, {
      score,
      passed,
      attempted_at: completedAt,
      status: "completed",
      answers: finalAnswers,
      difficulty_breakdown: difficultyBreakdown,
      certificate_serial: certificateSerial,
    });
    for (const questionId of selectedIds) {
      transaction.create(attemptedRef.doc(questionId), {
        question_id: questionId,
        course_id: freshAttempt.get("course_id"),
        attempt_id: attemptId,
        attempted_at: completedAt,
      });
    }
    transaction.delete(activeRef);
    return {
      score,
      passed,
      difficultyBreakdown,
      certificateSerial,
      completedAt: completedAt.toMillis(),
      courseId: freshAttempt.get("course_id") as string,
    };
  });

  const result = {
    status: "completed" as const,
    attemptId,
    courseTitle: COURSE_TITLES[finalResult.courseId] ?? finalResult.courseId,
    score: finalResult.score,
    passed: finalResult.passed,
    accuracy: Math.round((finalResult.score / QUESTION_COUNT) * 100),
    difficultyBreakdown: finalResult.difficultyBreakdown,
    certificateSerial: finalResult.certificateSerial,
    completedAt: finalResult.completedAt,
  };
  if (!finalResult.passed || !finalResult.certificateSerial) return result;

  const userSnap = await db.collection("test_users").doc(uid).get();
  const certificatePdf = await makeCertificatePdf({
    name: userSnap.get("name") as string,
    courseTitle: COURSE_TITLES[finalResult.courseId] ?? finalResult.courseId,
    score: finalResult.score,
    serial: finalResult.certificateSerial,
    completedAt: new Date(finalResult.completedAt),
  });
  return { ...result, certificatePdfBase64: certificatePdf.toString("base64") };
});

export const verifyTestCertificate = onCall(async (request) => {
  const serial = typeof request.data?.serial === "string" ? request.data.serial.trim() : "";
  if (!/^JD-TS-\d{4}-[0-9A-F-]{36}$/.test(serial)) {
    throw new HttpsError("invalid-argument", "Enter a valid certificate serial.");
  }
  const match = await db.collection("test_attempts").where("certificate_serial", "==", serial).limit(1).get();
  if (match.empty) return { verified: false };
  const attempt = match.docs[0].data();
  return {
    verified: attempt.status === "completed" && attempt.passed === true && attempt.score >= PASS_SCORE,
    name: (await db.collection("test_users").doc(attempt.user_id as string).get()).get("name"),
    courseTitle: COURSE_TITLES[attempt.course_id as string] ?? attempt.course_id,
    score: attempt.score,
    completedAt: (attempt.attempted_at as Timestamp).toMillis(),
    serial,
  };
});

async function makeCertificatePdf(input: {
  name: string;
  courseTitle: string;
  score: number;
  serial: string;
  completedAt: Date;
}) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const center = 421;
  page.drawRectangle({ x: 0, y: 0, width: 842, height: 595, color: rgb(0.055, 0.09, 0.15) });
  page.drawRectangle({
    x: 20, y: 20, width: 802, height: 555,
    borderColor: rgb(0.78, 0.62, 0.31), borderWidth: 2,
  });
  page.drawRectangle({
    x: 30, y: 30, width: 782, height: 535,
    borderColor: rgb(0.78, 0.62, 0.31), borderWidth: 0.5,
  });
  const centeredText = (text: string, y: number, size: number, font: typeof regular, color: ReturnType<typeof rgb>) => {
    const width = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: center - width / 2, y, size, font, color });
  };
  const gold = rgb(0.91, 0.76, 0.46);
  const white = rgb(0.96, 0.97, 0.99);
  const muted = rgb(0.73, 0.78, 0.85);
  centeredText("JUNIOR DREAM PRIVATE LIMITED", 508, 14, bold, gold);
  centeredText("CERTIFICATE OF ACHIEVEMENT", 444, 27, bold, white);
  centeredText("TEST SERIES ASSESSMENT", 418, 10, regular, muted);
  page.drawLine({ start: { x: 242, y: 398 }, end: { x: 600, y: 398 }, thickness: 1, color: gold });
  centeredText("This certificate is proudly presented to", 365, 12, regular, muted);
  centeredText(input.name.slice(0, 70), 326, 27, bold, white);
  centeredText(`for achieving ${input.score} / ${QUESTION_COUNT} in`, 291, 13, regular, muted);
  centeredText(input.courseTitle.slice(0, 70), 259, 18, bold, gold);
  centeredText(`Completed ${input.completedAt.toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" })}`, 218, 11, regular, muted);
  page.drawLine({ start: { x: 300, y: 173 }, end: { x: 542, y: 173 }, thickness: 0.7, color: gold });
  centeredText("VERIFICATION SERIAL", 148, 8, bold, muted);
  centeredText(input.serial, 128, 11, bold, gold);
  centeredText("Verify this certificate with Junior Dream using the serial above.", 92, 8, regular, muted);
  return Buffer.from(await pdf.save());
}
