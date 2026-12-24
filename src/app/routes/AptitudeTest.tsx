import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  GraduationCap,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  aptitudeQuestions,
  shuffleAptitudeQuestions,
} from "@/data/aptitudeQuestions";
import type { AptitudeQuestion } from "@/data/aptitudeQuestions";
import { saveAptitudeLead } from "@/lib/aptitudeLeads";
import type { AptitudeLeadInput } from "@/lib/aptitudeLeads";
import { getIndianMobileError, normalizeIndianMobile } from "@/lib/indianMobile";
import { focusFirstInvalid, getNameError, getTextError } from "@/lib/validation";
import "@/styles/aptitude-test.css";

const TEST_DURATION_SECONDS = 10 * 60;
const yearsOfStudy = ["1st year", "2nd year", "3rd year", "4th year", "Final year", "Postgraduate", "Other"];
const emptyLead: AptitudeLeadInput = {
  fullName: "",
  whatsappNumber: "",
  collegeName: "",
  yearOfStudy: "",
};

type TestStage = "landing" | "quiz" | "result";

function makeScorecardId() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `JD-APT-${new Date().getFullYear()}-${token}`;
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function getResultMessage(score: number) {
  if (score >= 9) return { title: "Excellent work!", message: "You showed strong accuracy across this aptitude practice set." };
  if (score >= 7) return { title: "A strong attempt!", message: "You have a solid foundation. A little targeted practice can sharpen it further." };
  if (score >= 4) return { title: "Good start!", message: "You have some strengths to build on. Review the explanations and keep practising." };
  return { title: "Keep building!", message: "Every strong result starts with practice. Review the solutions and give it another try." };
}

export function AptitudeTest() {
  const [stage, setStage] = useState<TestStage>("landing");
  const [captureOpen, setCaptureOpen] = useState(false);
  const [lead, setLead] = useState<AptitudeLeadInput>(emptyLead);
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState("");
  const [leadErrors, setLeadErrors] = useState<Partial<Record<"fullName" | "whatsappNumber" | "collegeName" | "yearOfStudy", string>>>({});
  const [savingLead, setSavingLead] = useState(false);
  const [questions, setQuestions] = useState<AptitudeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TEST_DURATION_SECONDS);
  const [scorecardId, setScorecardId] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const captureLock = useRef(false);
  const deadline = useRef<number | null>(null);

  const score = useMemo(
    () => questions.reduce((total, question) => total + (answers[question.id] === question.correctIndex ? 1 : 0), 0),
    [answers, questions],
  );
  const current = questions[currentQuestion];
  const resultMessage = getResultMessage(score);
  const accuracy = questions.length ? Math.round((score / questions.length) * 100) : 0;
  const answeredCount = Object.keys(answers).length;

  useEffect(() => {
    if (stage !== "quiz" || deadline.current === null) return;
    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((deadline.current! - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) setStage("result");
    };
    updateTimer();
    const timer = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    if (!captureOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !savingLead) setCaptureOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [captureOpen, savingLead]);

  async function handleLeadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (captureLock.current) return;
    setFormError("");
    const normalizedNumber = normalizeIndianMobile(lead.whatsappNumber);
    // One red message under each field, like the Contact and Apply forms (JD_UI_035).
    const errors = {
      fullName: getNameError(lead.fullName),
      whatsappNumber: getIndianMobileError(lead.whatsappNumber),
      collegeName: getTextError(lead.collegeName, "Please enter your college name."),
      yearOfStudy: lead.yearOfStudy ? "" : "Please select your year of study.",
    };
    setLeadErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      focusFirstInvalid(event.currentTarget);
      return;
    }
    if (!consent) {
      setFormError("Please agree to the privacy notice to continue.");
      return;
    }

    captureLock.current = true;
    setSavingLead(true);
    try {
      await saveAptitudeLead({
        fullName: lead.fullName.trim(),
        whatsappNumber: `+91${normalizedNumber}`,
        collegeName: lead.collegeName.trim(),
        yearOfStudy: lead.yearOfStudy,
      });
      const randomizedQuestions = shuffleAptitudeQuestions(aptitudeQuestions);
      setQuestions(randomizedQuestions);
      setAnswers({});
      setCurrentQuestion(0);
      setTimeLeft(TEST_DURATION_SECONDS);
      setScorecardId(makeScorecardId());
      deadline.current = Date.now() + TEST_DURATION_SECONDS * 1000;
      setCaptureOpen(false);
      setStage("quiz");
    } catch (error) {
      console.error("Aptitude test lead could not be saved.", error);
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
      if (code.includes("permission-denied")) {
        setFormError("Lead capture is not configured yet. Please ask the site team to publish the aptitude-test Firestore rules.");
      } else if (code.includes("network") || code.includes("unavailable")) {
        setFormError("We couldn't connect to save your details. Check your connection and try again.");
      } else {
        setFormError("We couldn't securely save your details. Please try again in a moment.");
      }
    } finally {
      captureLock.current = false;
      setSavingLead(false);
    }
  }

  function selectAnswer(optionIndex: number) {
    if (!current) return;
    setAnswers((previous) => ({ ...previous, [current.id]: optionIndex }));
  }

  async function downloadScorecard() {
    setPdfError("");
    setPdfBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      pdf.setFillColor(14, 25, 44);
      pdf.rect(0, 0, pageWidth, pageHeight, "F");
      pdf.setDrawColor(207, 166, 84);
      pdf.setLineWidth(1.2);
      pdf.rect(10, 10, pageWidth - 20, pageHeight - 20);
      pdf.setTextColor(232, 194, 112);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text("JUNIOR DREAM PRIVATE LIMITED", pageWidth / 2, 29, { align: "center" });
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(28);
      pdf.text("APTITUDE TEST SCORECARD", pageWidth / 2, 48, { align: "center" });
      pdf.setTextColor(219, 225, 232);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(13);
      pdf.text("Placement Readiness Practice Assessment", pageWidth / 2, 58, { align: "center" });
      pdf.setDrawColor(207, 166, 84);
      pdf.line(60, 68, pageWidth - 60, 68);
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(23);
      pdf.setFont("helvetica", "bold");
      pdf.text(lead.fullName.trim(), pageWidth / 2, 85, { align: "center" });
      pdf.setTextColor(232, 194, 112);
      pdf.setFontSize(17);
      pdf.text(`Score: ${score} / ${questions.length}`, pageWidth / 2, 103, { align: "center" });
      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(12);
      pdf.text(`Accuracy: ${accuracy}%     |     Answered: ${answeredCount} / ${questions.length}`, pageWidth / 2, 114, { align: "center" });
      pdf.setTextColor(219, 225, 232);
      pdf.setFontSize(11);
      pdf.text(resultMessage.title, pageWidth / 2, 128, { align: "center" });
      pdf.setTextColor(232, 194, 112);
      pdf.setFontSize(10);
      pdf.text(`Unique Scorecard ID: ${scorecardId}`, pageWidth / 2, 144, { align: "center" });
      pdf.setTextColor(176, 187, 199);
      pdf.setFontSize(8);
      pdf.text(`Issued ${new Date().toLocaleDateString("en-IN")}  |  Self-assessment practice result; not a proctored credential.`, pageWidth / 2, 157, { align: "center" });
      pdf.save(`junior-dream-scorecard-${scorecardId}.pdf`);
    } catch {
      setPdfError("We couldn't generate the scorecard PDF. Please try again.");
    } finally {
      setPdfBusy(false);
    }
  }

  const shareText = `I scored ${score}/${questions.length} (${accuracy}%) in Junior Dream's free placement-readiness aptitude practice test.`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${window.location.origin}/aptitude-test`)}`;
  const linkedInShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${window.location.origin}/aptitude-test`)}`;

  return (
    <main className="aptitude-shell min-h-screen bg-[#F6F6F3] text-[#111827]">
      <div className="aptitude-topbar">
        <Link to="/professional" className="aptitude-brand" aria-label="Junior Dream home">
          <span className="aptitude-brand__mark"><GraduationCap size={19} aria-hidden="true" /></span>
          <span>JUNIOR DREAM <span className="aptitude-brand__divider">/</span> CAREER READINESS</span>
        </Link>
        <Link to="/professional" className="aptitude-back-link"><ArrowLeft size={15} aria-hidden="true" /> Back to website</Link>
      </div>

      {stage === "landing" && (
        <section className="aptitude-landing">
          <div className="aptitude-hero-copy">
            <span className="aptitude-eyebrow"><Sparkles size={14} aria-hidden="true" /> Free 10-minute assessment</span>
            <h1>Are you placement-ready? Take a 10-Minute Free Aptitude Test &amp; Get a Verified Scorecard Instantly!</h1>
            <p>Try a quick placement-style practice test across quantitative aptitude, logical reasoning, and verbal ability. Get your score and review your answers as soon as you finish.</p>
            <button type="button" className="aptitude-primary-button" onClick={() => setCaptureOpen(true)}>
              Start Free Test <ArrowRight size={17} aria-hidden="true" />
            </button>
            <div className="aptitude-trust-row">
              <span><Clock3 size={15} aria-hidden="true" /> 10 minutes</span>
              <span><CheckCircle2 size={15} aria-hidden="true" /> 10 questions</span>
              <span><ShieldCheck size={15} aria-hidden="true" /> Free practice</span>
            </div>
          </div>
          <div className="aptitude-preview-card" aria-label="Test details">
            <div className="aptitude-preview-card__top"><span>YOUR QUICK CHECK-IN</span><span className="aptitude-preview-card__icon"><Award size={18} aria-hidden="true" /></span></div>
            <div className="aptitude-preview-card__score">10 <span>questions</span></div>
            <p>One focused practice test. A clear snapshot of how you did today.</p>
            <div className="aptitude-preview-card__progress" aria-hidden="true"><span /></div>
            <div className="aptitude-preview-card__progress-note"><span>QUICK. FOCUSED. FREE.</span><span>01 — 10</span></div>
            <div className="aptitude-skill-list">
              <div><span className="aptitude-skill-dot aptitude-skill-dot--gold" /><span>Quantitative aptitude</span><strong>04</strong></div>
              <div><span className="aptitude-skill-dot aptitude-skill-dot--blue" /><span>Logical reasoning</span><strong>04</strong></div>
              <div><span className="aptitude-skill-dot aptitude-skill-dot--green" /><span>Verbal ability</span><strong>02</strong></div>
            </div>
            <div className="aptitude-preview-card__note"><ShieldCheck size={14} aria-hidden="true" /><span>No sign-up required</span><span className="aptitude-preview-card__note-divider">·</span><span>Start when you're ready</span></div>
          </div>
        </section>
      )}

      {stage === "quiz" && current && (
        <section className="aptitude-quiz-wrap">
          <div className="aptitude-quiz-heading">
            <div><p className="aptitude-eyebrow">PLACEMENT READINESS PRACTICE</p><h1>Focus on one question at a time.</h1></div>
            <div className={`aptitude-timer ${timeLeft <= 60 ? "aptitude-timer--urgent" : ""}`} aria-live="polite">
              <Clock3 size={18} aria-hidden="true" /><span>{formatTime(timeLeft)}</span><small>remaining</small>
            </div>
          </div>
          <div className="aptitude-quiz-grid">
            <article className="aptitude-question-card">
              <div className="aptitude-question-meta">
                <span>{current.category}</span>
                <span>Question {currentQuestion + 1} of {questions.length}</span>
              </div>
              <div className="aptitude-progress-track" aria-label={`${currentQuestion + 1} of ${questions.length} questions`}><span style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }} /></div>
              <h2>{current.prompt}</h2>
              <div className="aptitude-options" role="radiogroup" aria-label="Answer options">
                {current.options.map((option, index) => {
                  const selected = answers[current.id] === index;
                  return (
                    <button key={option} type="button" role="radio" aria-checked={selected} onClick={() => selectAnswer(index)} className={`aptitude-option ${selected ? "aptitude-option--selected" : ""}`}>
                      <span className="aptitude-option__letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>{selected && <Check size={17} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <div className="aptitude-question-actions">
                <button type="button" className="aptitude-secondary-button" onClick={() => setCurrentQuestion((index) => Math.max(0, index - 1))} disabled={currentQuestion === 0}><ArrowLeft size={15} aria-hidden="true" /> Previous</button>
                {currentQuestion < questions.length - 1 ? (
                  <button type="button" className="aptitude-primary-button" onClick={() => setCurrentQuestion((index) => Math.min(questions.length - 1, index + 1))}>Next <ArrowRight size={15} aria-hidden="true" /></button>
                ) : (
                  <button type="button" className="aptitude-primary-button" onClick={() => setStage("result")}>Submit test <CheckCircle2 size={16} aria-hidden="true" /></button>
                )}
              </div>
            </article>
            <aside className="aptitude-palette-card">
              <h2>Question palette</h2>
              <p>Choose a question to review.</p>
              <div className="aptitude-palette">
                {questions.map((question, index) => (
                  <button key={question.id} type="button" onClick={() => setCurrentQuestion(index)} aria-label={`Question ${index + 1}${answers[question.id] !== undefined ? ", answered" : ", unanswered"}`} aria-current={index === currentQuestion ? "step" : undefined} className={`aptitude-palette__item ${index === currentQuestion ? "aptitude-palette__item--current" : ""} ${answers[question.id] !== undefined ? "aptitude-palette__item--answered" : ""}`}>{index + 1}</button>
                ))}
              </div>
              <div className="aptitude-palette-legend"><span><i className="aptitude-legend-dot aptitude-legend-dot--answered" /> Answered</span><span><i className="aptitude-legend-dot aptitude-legend-dot--unanswered" /> Not answered</span></div>
              <p className="aptitude-palette-count">{answeredCount} of {questions.length} answered</p>
            </aside>
          </div>
          <p className="aptitude-quiz-footnote">Your lead details were saved securely before the test began. This practice test is not a proctored assessment.</p>
        </section>
      )}

      {stage === "result" && (
        <section className="aptitude-result-wrap">
          <div className="aptitude-result-heading"><span className="aptitude-result-badge"><Award size={24} aria-hidden="true" /></span><p className="aptitude-eyebrow">YOUR PRACTICE RESULT</p><h1>{resultMessage.title}</h1><p>{resultMessage.message}</p></div>
          <div className="aptitude-result-grid">
            <div className="aptitude-score-card"><span>YOUR SCORE</span><strong>{score}<small> / {questions.length}</small></strong><div className="aptitude-score-bar"><span style={{ width: `${accuracy}%` }} /></div><p>{accuracy}% accuracy across the full test</p></div>
            <div className="aptitude-result-details"><div><span>Answered</span><strong>{answeredCount} / {questions.length}</strong></div><div><span>Time used</span><strong>{formatTime(TEST_DURATION_SECONDS - timeLeft)}</strong></div><div><span>Scorecard ID</span><strong className="aptitude-score-id">{scorecardId}</strong></div></div>
          </div>
          <div className="aptitude-result-actions">
            <button type="button" onClick={downloadScorecard} disabled={pdfBusy} className="aptitude-primary-button"><Download size={16} aria-hidden="true" /> {pdfBusy ? "Preparing PDF..." : "Download scorecard"}</button>
            <a href={whatsappShareUrl} target="_blank" rel="noreferrer" className="aptitude-share-button"><MessageCircle size={16} aria-hidden="true" /> Share on WhatsApp</a>
            <a href={linkedInShareUrl} target="_blank" rel="noreferrer" className="aptitude-share-button aptitude-share-button--linkedin">Share on LinkedIn <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
          {pdfError && <p className="aptitude-form-error aptitude-pdf-error" role="alert">{pdfError}</p>}
          <p className="aptitude-result-disclaimer">Your scorecard ID is a unique reference for this practice attempt. This self-assessment is not proctored, independently verified, or a credential; no percentile ranking is claimed.</p>
          <details className="aptitude-review">
            <summary>Review answers and explanations</summary>
            <div className="aptitude-review-list">
              {questions.map((question, index) => {
                const answered = answers[question.id];
                const correct = answered === question.correctIndex;
                return (
                  <article key={question.id} className="aptitude-review-item">
                    <div className="aptitude-review-item__heading"><span className={`aptitude-review-status ${correct ? "aptitude-review-status--correct" : "aptitude-review-status--incorrect"}`}>{correct ? "Correct" : answered === undefined ? "Not answered" : "Review"}</span><span>Question {index + 1} · {question.category}</span></div>
                    <h3>{question.prompt}</h3>
                    <p>Your answer: {answered === undefined ? "Not answered" : question.options[answered]}</p>
                    <p className="aptitude-correct-answer">Correct answer: {question.options[question.correctIndex]}</p>
                    <p>{question.explanation}</p>
                  </article>
                );
              })}
            </div>
          </details>
          <div className="aptitude-result-footer"><Link to="/professional" className="aptitude-secondary-button"><ArrowLeft size={15} aria-hidden="true" /> Back to Junior Dream</Link><button type="button" className="aptitude-restart-button" onClick={() => { setStage("landing"); setLead(emptyLead); setConsent(false); setQuestions([]); setAnswers({}); setTimeLeft(TEST_DURATION_SECONDS); deadline.current = null; }}>Take the test again</button></div>
        </section>
      )}

      {captureOpen && (
        <div className="aptitude-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingLead) setCaptureOpen(false); }}>
          <section className="aptitude-modal" role="dialog" aria-modal="true" aria-labelledby="aptitude-modal-title">
            <button type="button" className="aptitude-modal-close" onClick={() => setCaptureOpen(false)} disabled={savingLead} aria-label="Close form"><X size={18} /></button>
            <span className="aptitude-modal-icon"><GraduationCap size={22} aria-hidden="true" /></span>
            <p className="aptitude-eyebrow">BEFORE YOU BEGIN</p>
            <h2 id="aptitude-modal-title">Your scorecard starts here.</h2>
            <p className="aptitude-modal-intro">Share a few details so we can prepare your free practice test.</p>
            <form onSubmit={handleLeadSubmit} noValidate className="aptitude-lead-form">
              <label><span>Full name <span className="aptitude-required" aria-hidden="true">*</span></span><input autoFocus name="fullName" autoComplete="name" value={lead.fullName} onChange={(event) => { setLead((previous) => ({ ...previous, fullName: event.target.value })); setLeadErrors((previous) => ({ ...previous, fullName: "" })); }} minLength={2} maxLength={100} placeholder="Enter your full name" required aria-invalid={Boolean(leadErrors.fullName)} aria-describedby={leadErrors.fullName ? "aptitude-fullName-error" : undefined} />{leadErrors.fullName && <span id="aptitude-fullName-error" className="aptitude-field-error">{leadErrors.fullName}</span>}</label>
              <label><span>WhatsApp number <span className="aptitude-required" aria-hidden="true">*</span></span><div className="aptitude-phone-input"><span>+91</span><input name="whatsappNumber" type="tel" inputMode="numeric" autoComplete="tel-national" value={lead.whatsappNumber} onChange={(event) => { setLead((previous) => ({ ...previous, whatsappNumber: normalizeIndianMobile(event.target.value) })); setLeadErrors((previous) => ({ ...previous, whatsappNumber: "" })); }} maxLength={18} placeholder="10-digit number" required aria-invalid={Boolean(leadErrors.whatsappNumber)} aria-describedby={leadErrors.whatsappNumber ? "aptitude-whatsapp-error" : undefined} /></div>{leadErrors.whatsappNumber && <span id="aptitude-whatsapp-error" className="aptitude-field-error">{leadErrors.whatsappNumber}</span>}</label>
              <label><span>College name <span className="aptitude-required" aria-hidden="true">*</span></span><input name="collegeName" value={lead.collegeName} onChange={(event) => { setLead((previous) => ({ ...previous, collegeName: event.target.value })); setLeadErrors((previous) => ({ ...previous, collegeName: "" })); }} minLength={2} maxLength={150} placeholder="Your college or university" required aria-invalid={Boolean(leadErrors.collegeName)} aria-describedby={leadErrors.collegeName ? "aptitude-college-error" : undefined} />{leadErrors.collegeName && <span id="aptitude-college-error" className="aptitude-field-error">{leadErrors.collegeName}</span>}</label>
              <label><span>Year of study <span className="aptitude-required" aria-hidden="true">*</span></span><select name="yearOfStudy" value={lead.yearOfStudy} onChange={(event) => { setLead((previous) => ({ ...previous, yearOfStudy: event.target.value })); setLeadErrors((previous) => ({ ...previous, yearOfStudy: "" })); }} required aria-invalid={Boolean(leadErrors.yearOfStudy)} aria-describedby={leadErrors.yearOfStudy ? "aptitude-year-error" : undefined}><option value="" disabled>Select your current year</option>{yearsOfStudy.map((year) => <option key={year} value={year}>{year}</option>)}</select>{leadErrors.yearOfStudy && <span id="aptitude-year-error" className="aptitude-field-error">{leadErrors.yearOfStudy}</span>}</label>
              <label className="aptitude-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /><span>I agree to Junior Dream processing these details to provide my scorecard and contact me about placement preparation. Read our <Link to="/privacy" target="_blank">Privacy Policy</Link>.</span></label>
              {formError && <p className="aptitude-form-error" role="alert">{formError}</p>}
              <button type="submit" disabled={savingLead} className="aptitude-primary-button">{savingLead ? "Saving your details..." : "Continue to free test"} <ArrowRight size={16} aria-hidden="true" /></button>
              <p className="aptitude-form-secure"><ShieldCheck size={14} aria-hidden="true" /> Your details are stored securely and never shown on your scorecard.</p>
            </form>
          </section>
        </div>
      )}
      <footer className="aptitude-footer">© {new Date().getFullYear()} Junior Dream Private Limited <span>·</span> Free placement-readiness practice</footer>
    </main>
  );
}

export default AptitudeTest;
