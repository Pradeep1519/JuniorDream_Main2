import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/firebase";

export interface TestProfile {
  fullName: string;
  email: string;
  whatsappNumber: string;
  college: string;
  year: string;
}

export interface TestQuestion {
  question_id: string;
  course_id: string;
  question_text: string;
  code_snippet: string | null;
  options: string[];
  difficulty_level: "basic" | "intermediate" | "hard";
}

export interface TestSession {
  attemptId: string;
  courseId: string;
  courseTitle: string;
  questions: TestQuestion[];
  expiresAt: number;
}

export interface TestResult {
  status: "completed";
  attemptId: string;
  courseTitle?: string;
  score: number;
  passed: boolean;
  accuracy: number;
  difficultyBreakdown: Record<"basic" | "intermediate" | "hard", { correct: number; total: number }>;
  certificateSerial: string | null;
  completedAt: number;
  certificatePdfBase64?: string;
}

interface ResumeResult {
  status: "in_progress" | "completed";
  attemptId: string;
  courseId?: string;
  courseTitle?: string;
  questions?: TestQuestion[];
  expiresAt?: number;
  answers?: Record<string, number>;
  markedQuestionIds?: string[];
  score?: number;
  passed?: boolean;
  accuracy?: number;
  difficultyBreakdown?: TestResult["difficultyBreakdown"];
  certificateSerial?: string | null;
  completedAt?: number;
}

export async function startTest(courseId: string, profile: TestProfile) {
  const callable = httpsCallable<{ courseId: string; profile: TestProfile }, TestSession>(functions, "startTest");
  return (await callable({ courseId, profile })).data;
}

export async function resumeTest(attemptId: string) {
  const callable = httpsCallable<{ attemptId: string }, ResumeResult>(functions, "resumeTest");
  return (await callable({ attemptId })).data;
}

export async function saveTestProgress(
  attemptId: string,
  answers: Record<string, number>,
  markedQuestionIds: string[],
) {
  const callable = httpsCallable<
    { attemptId: string; answers: Record<string, number>; markedQuestionIds: string[] },
    { saved: boolean }
  >(functions, "saveTestProgress");
  return (await callable({ attemptId, answers, markedQuestionIds })).data;
}

export async function submitTest(attemptId: string, answers: Record<string, number>) {
  const callable = httpsCallable<
    { attemptId: string; answers: Record<string, number> },
    TestResult
  >(functions, "submitTest");
  return (await callable({ attemptId, answers })).data;
}

export async function verifyTestCertificate(serial: string) {
  const callable = httpsCallable<{ serial: string }, {
    verified: boolean;
    name?: string;
    courseTitle?: string;
    score?: number;
    completedAt?: number;
    serial?: string;
  }>(functions, "verifyTestCertificate");
  return (await callable({ serial })).data;
}
