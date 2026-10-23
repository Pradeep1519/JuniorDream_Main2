import { useCallback, useEffect, useRef, useState } from "react";
import { isSignInWithEmailLink, onAuthStateChanged, signInWithEmailLink } from "firebase/auth";
import { Link, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Download, Flag, ShieldCheck } from "lucide-react";
import { auth } from "@/lib/firebase";
import { resumeTest, saveTestProgress, startTest, submitTest, verifyTestCertificate, type TestProfile, type TestQuestion, type TestResult, type TestSession } from "@/lib/testSeries";
import "@/styles/test-series.css";

const questionCount = 20;
const emailKey = "jd-test-series-email";
const profileKey = "jd-test-series-profile";
const profileCreatedKey = "jd-test-series-created";

type SessionView = TestSession;

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remaining = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remaining}`;
}

function getResultBand(score: number) {
  if (score >= 18) return { title: "Exceptional performance", text: "You demonstrated strong readiness across the assessment. Keep sharpening your skills with regular practice." };
  if (score >= 16) return { title: "Strong performance", text: "You met the assessment benchmark. Your score reflects a solid foundation across the tested skills." };
  if (score >= 12) return { title: "Good progress", text: "You have a promising foundation. Focus your next practice sessions on the areas with the most room to grow." };
  return { title: "A useful starting point", text: "Every strong result starts with a clear baseline. Review the concepts and try another assessment after focused practice." };
}

function toPdfBlob(base64: string) {
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: "application/pdf" });
}

export function TestWorkspace() {
  const [searchParams] = useSearchParams();
  const requestedAttemptId = searchParams.get("attemptId");
  const callbackCourseId = searchParams.get("courseId");
  const [session, setSession] = useState<SessionView | null>(null);
  const [result, setResult] = useState<TestResult | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [verifySerial, setVerifySerial] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");
  const submitStarted = useRef(false);
  const expirySubmitStarted = useRef(false);
  const progressSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const answerRef = useRef(answers);
  answerRef.current = answers;

  const acceptCompleted = useCallback((completed: TestResult) => {
    setResult(completed);
    setSession(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const callback = isSignInWithEmailLink(auth, window.location.href);
    const loadAttempt = async () => {
      if (!requestedAttemptId) {
        setError("Assessment access is locked. Start from a professional course page to begin.");
        setLoading(false);
        return;
      }
      try {
        const resumed = await resumeTest(requestedAttemptId);
        if (!active) return;
        if (resumed.status === "completed") {
          const completed = resumed as TestResult;
          acceptCompleted(completed);
        } else {
          setSession(resumed as SessionView);
          setAnswers(resumed.answers ?? {});
          answerRef.current = resumed.answers ?? {};
          setMarked(resumed.markedQuestionIds ?? []);
          setRemaining(Math.max(0, Math.ceil(((resumed.expiresAt ?? 0) - Date.now()) / 1000)));
          setLoading(false);
        }
      } catch (resumeError) {
        if (!active) return;
        setError(resumeError instanceof Error ? resumeError.message : "Unable to load your assessment.");
        setLoading(false);
      }
    };

    if (callback) {
      const email = localStorage.getItem(emailKey);
      const storedProfile = localStorage.getItem(profileKey);
      const profileCreated = Number(localStorage.getItem(profileCreatedKey));
      if (!email || !storedProfile || !callbackCourseId || !profileCreated || Date.now() - profileCreated > 60 * 60 * 1000) {
        localStorage.removeItem(emailKey);
        localStorage.removeItem(profileKey);
        localStorage.removeItem(profileCreatedKey);
        setError("This sign-in link is missing its saved assessment details. Return to the course page and request a new link.");
        setLoading(false);
        return () => { active = false; };
      }
      let profile: TestProfile;
      try {
        profile = JSON.parse(storedProfile) as TestProfile;
      } catch {
        setError("Saved assessment details could not be read. Return to the course page and request a new link.");
        setLoading(false);
        return () => { active = false; };
      }
      void signInWithEmailLink(auth, email, window.location.href)
        .then(async (credential) => {
          if (!credential.user.emailVerified) throw new Error("Verify your email before starting the assessment.");
          localStorage.removeItem(emailKey);
          localStorage.removeItem(profileKey);
          localStorage.removeItem(profileCreatedKey);
          const started = await startTest(callbackCourseId, profile);
          if (!active) return;
          window.history.replaceState({}, "", `/test-workspace?attemptId=${encodeURIComponent(started.attemptId)}`);
          setSession(started);
          setRemaining(Math.max(0, Math.ceil((started.expiresAt - Date.now()) / 1000)));
          setLoading(false);
        })
        .catch((callbackError: unknown) => {
          if (!active) return;
          setError(callbackError instanceof Error ? callbackError.message : "Email verification failed. Request a new sign-in link.");
          setLoading(false);
        });
      return () => { active = false; };
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user?.emailVerified) {
        setError("Assessment access is locked. Start from a professional course page and verify your email.");
        setLoading(false);
        return;
      }
      void loadAttempt();
    }, (authError) => {
      setError(authError.message);
      setLoading(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [acceptCompleted, callbackCourseId, requestedAttemptId]);

  const finishTest = useCallback(async () => {
    if (!session || submitStarted.current) return;
    submitStarted.current = true;
    setSubmitting(true);
    setError("");
    try {
      await progressSaveQueue.current;
      const completed = await submitTest(session.attemptId, answerRef.current);
      setResult(completed);
      setSession(null);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit your assessment.");
      submitStarted.current = false;
    } finally {
      setSubmitting(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session || result || submitting) return;
    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0 && !expirySubmitStarted.current) {
        expirySubmitStarted.current = true;
        void finishTest();
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [finishTest, result, session, submitting]);

  const question = session?.questions[currentQuestion];
  const answeredCount = Object.keys(answers).length;
  const isMarked = question ? marked.includes(question.question_id) : false;

  const queueProgressSave = (nextAnswers: Record<string, number>, nextMarks: string[]) => {
    if (!session) return;
    progressSaveQueue.current = progressSaveQueue.current.then(async () => {
      try {
        await saveTestProgress(session.attemptId, nextAnswers, nextMarks);
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : "Your latest progress could not be saved.");
      }
    });
  };

  const downloadCertificate = () => {
    if (!result?.certificatePdfBase64) return;
    const url = URL.createObjectURL(toPdfBlob(result.certificatePdfBase64));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${result.certificateSerial ?? "junior-dream-scorecard"}.pdf`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const shareScore = async () => {
    if (!result) return;
    const shareText = `I scored ${result.score}/20 (${result.accuracy}%) in the ${result.courseTitle ?? "Junior Dream"} Test Series Assessment.${result.certificateSerial ? ` Verification ID: ${result.certificateSerial}.` : ""}`;
    const shareUrl = window.location.origin;
    if (navigator.share) {
      try {
        await navigator.share({ title: "My Junior Dream assessment score", text: shareText, url: shareUrl });
      } catch (shareError) {
        if (shareError instanceof Error && shareError.name !== "AbortError") {
          setError("Sharing was not available. Use the WhatsApp or LinkedIn buttons instead.");
        }
      }
    }
  };

  const checkCertificate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setVerificationMessage("");
    try {
      const verification = await verifyTestCertificate(verifySerial);
      setVerificationMessage(verification.verified
        ? `Verified: ${verification.name} scored ${verification.score}/20 in ${verification.courseTitle}.`
        : "No valid certificate was found for that serial.");
    } catch (verificationError) {
      setVerificationMessage(verificationError instanceof Error ? verificationError.message : "Unable to verify this certificate.");
    }
  };

  if (loading || submitting) {
    return (
      <main className="jd-test-shell">
        <div className="jd-test-loading" role="status">
          <span className="jd-test-spinner" />
          <p>{submitting ? "Calculating your verified results…" : "Securing your assessment…"}</p>
          <div className="jd-test-shimmer" aria-hidden="true"><i /><i /><i /></div>
        </div>
      </main>
    );
  }

  if (result) {
    const band = getResultBand(result.score);
    const shareText = `I scored ${result.score}/20 (${result.accuracy}%) in the ${result.courseTitle ?? "Junior Dream"} Test Series Assessment.${result.certificateSerial ? ` Verification ID: ${result.certificateSerial}.` : ""}`;
    const shareUrl = window.location.origin;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
    const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
    return (
      <main className="jd-test-shell">
        <div className="jd-test-result">
          <div className="jd-test-brand"><span>JD</span><div>JUNIOR DREAM<small>PRIVATE LIMITED</small></div></div>
          <div className="jd-result-heading"><p>Assessment complete</p><h1>{band.title}</h1><span>{band.text}</span></div>
          <div className="jd-result-score">
            <div><strong>{result.score}<small>/20</small></strong><span>Overall score</span></div>
            <div><strong>{result.accuracy}%</strong><span>Accuracy</span></div>
            <div><strong>{result.passed ? "Passed" : "Keep going"}</strong><span>{result.passed ? "80% benchmark" : "Target: 16/20"}</span></div>
          </div>
          <section className="jd-difficulty-card">
            <h2>Performance by difficulty</h2>
            {(["basic", "intermediate", "hard"] as const).map((level) => {
              const item = result.difficultyBreakdown?.[level] ?? { correct: 0, total: 0 };
              return <div className="jd-difficulty-row" key={level}><span>{level}</span><div><i style={{ width: `${item.total ? (item.correct / item.total) * 100 : 0}%` }} /></div><b>{item.correct}/{item.total}</b></div>;
            })}
          </section>
          {result.passed && result.certificateSerial && (
            <>
              <section className="jd-certificate-panel">
                <div><ShieldCheck size={21} /><div><strong>Verified achievement certificate</strong><span>Serial: {result.certificateSerial}</span></div></div>
                <button type="button" onClick={downloadCertificate} disabled={!result.certificatePdfBase64}><Download size={15} /> Download PDF</button>
              </section>
              <form className="jd-certificate-verify" onSubmit={(event) => void checkCertificate(event)}>
                <label htmlFor="result-certificate-serial">Verify this serial</label>
                <div><input id="result-certificate-serial" value={verifySerial || result.certificateSerial} onChange={(event) => setVerifySerial(event.target.value.toUpperCase())} required /><button type="submit">Verify certificate</button></div>
                {verificationMessage && <p role="status">{verificationMessage}</p>}
              </form>
            </>
          )}
          <div className="jd-result-share">
            {typeof navigator !== "undefined" && "share" in navigator && <button type="button" onClick={() => void shareScore()}>Share score</button>}
            <a href={whatsappUrl} target="_blank" rel="noreferrer">Share on WhatsApp</a>
            <a href={linkedInUrl} target="_blank" rel="noreferrer">Share on LinkedIn</a>
          </div>
          {error && <p className="jd-test-error" role="alert">{error}</p>}
          <Link to="/professional/programs" className="jd-test-back"><ArrowLeft size={15} /> Explore professional programs</Link>
          <p className="jd-score-disclaimer">This scorecard reports your result for this assessment only. The percentile and comparative ranking are not currently calculated.</p>
        </div>
      </main>
    );
  }

  if (!session || !question) {
    return (
      <main className="jd-test-shell">
        <div className="jd-test-locked">
          <div className="jd-test-brand"><span>JD</span><div>JUNIOR DREAM<small>PRIVATE LIMITED</small></div></div>
          <h1>Assessment workspace</h1>
          <p>{error || "Start from a professional course page to request your secure assessment link."}</p>
          {error && !error.startsWith("Assessment access is locked") && <p className="jd-test-error" role="alert">{error}</p>}
          <Link to="/professional/programs" className="jd-test-back"><ArrowLeft size={15} /> Browse courses</Link>
          <form className="jd-certificate-verify" onSubmit={(event) => void checkCertificate(event)}>
            <label htmlFor="certificate-serial">Verify a certificate serial</label>
            <div><input id="certificate-serial" value={verifySerial} onChange={(event) => setVerifySerial(event.target.value.toUpperCase())} placeholder="JD-TS-2026-…" required /><button type="submit">Verify</button></div>
            {verificationMessage && <p role="status">{verificationMessage}</p>}
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="jd-test-shell">
      <header className="jd-test-header">
        <div className="jd-test-brand"><span>JD</span><div>JUNIOR DREAM<small>PRIVATE LIMITED</small></div></div>
        <div className={`jd-test-clock ${remaining < 60 ? "is-urgent" : ""}`} aria-live="polite"><Clock3 size={17} /><span>{formatTime(remaining)}</span><small>TIME LEFT</small></div>
        <div className="jd-test-course-title">{session.courseTitle}</div>
      </header>
      <div className="jd-test-layout">
        <section className="jd-question-card">
          <div className="jd-question-topline"><span>QUESTION {currentQuestion + 1} OF {questionCount}</span><span className={`jd-difficulty jd-difficulty-${question.difficulty_level}`}>{question.difficulty_level}</span></div>
          <div className="jd-question-progress"><i style={{ width: `${((currentQuestion + 1) / questionCount) * 100}%` }} /></div>
          <h1>{question.question_text}</h1>
          {question.code_snippet && <pre className="jd-question-code"><code>{question.code_snippet}</code></pre>}
          <div className="jd-option-list" role="radiogroup" aria-label="Answer options">
            {question.options.map((option, index) => (
              <button type="button" role="radio" aria-checked={answers[question.question_id] === index} className={`jd-option ${answers[question.question_id] === index ? "is-selected" : ""}`} key={`${question.question_id}-${index}`} onClick={() => {
                const nextAnswers = { ...answerRef.current, [question.question_id]: index };
                answerRef.current = nextAnswers;
                setAnswers(nextAnswers);
                queueProgressSave(nextAnswers, marked);
              }}>
                <span>{String.fromCharCode(65 + index)}</span><span>{option}</span>{answers[question.question_id] === index && <CheckCircle2 size={17} />}
              </button>
            ))}
          </div>
          <div className="jd-question-actions">
            <button type="button" className={`jd-review-button ${isMarked ? "is-marked" : ""}`} onClick={() => {
              const nextMarks = isMarked ? marked.filter((id) => id !== question.question_id) : [...marked, question.question_id];
              setMarked(nextMarks);
              queueProgressSave(answerRef.current, nextMarks);
            }}>
              <Flag size={15} /> {isMarked ? "Remove review mark" : "Mark for review"}
            </button>
            <div>
              <button type="button" className="jd-previous-button" disabled={currentQuestion === 0} onClick={() => setCurrentQuestion((current) => current - 1)}>Previous</button>
              {currentQuestion < questionCount - 1
                ? <button type="button" className="jd-next-button" onClick={() => setCurrentQuestion((current) => current + 1)}>Next <ArrowRight size={15} /></button>
                : <button type="button" className="jd-next-button" onClick={() => void finishTest()}>Submit assessment <ArrowRight size={15} /></button>}
            </div>
          </div>
          {error && <p className="jd-test-error" role="alert">{error}</p>}
        </section>
        <aside className="jd-question-sidebar">
          <div className="jd-palette-heading"><div><span>Question palette</span><small>{answeredCount} of {questionCount} answered</small></div><span>{marked.length} marked</span></div>
          <div className="jd-question-palette">
            {session.questions.map((item: TestQuestion, index) => {
              const answered = Object.prototype.hasOwnProperty.call(answers, item.question_id);
              const flagged = marked.includes(item.question_id);
              return <button type="button" key={item.question_id} aria-label={`Question ${index + 1}${answered ? ", answered" : ", unanswered"}${flagged ? ", marked for review" : ""}`} aria-current={currentQuestion === index ? "step" : undefined} className={`jd-palette-item ${answered ? "is-answered" : ""} ${flagged ? "is-marked" : ""} ${currentQuestion === index ? "is-current" : ""}`} onClick={() => setCurrentQuestion(index)}>{index + 1}</button>;
            })}
          </div>
          <div className="jd-palette-legend"><span><i className="is-unanswered" /> Unanswered</span><span><i className="is-answered" /> Answered</span><span><i className="is-marked" /> Review</span></div>
          <button type="button" className="jd-submit-sidebar" onClick={() => void finishTest()}>Submit assessment</button>
          <p className="jd-test-note">Your timer is based on the secure server deadline. An unanswered question counts as incorrect.</p>
        </aside>
      </div>
    </main>
  );
}

export default TestWorkspace;
