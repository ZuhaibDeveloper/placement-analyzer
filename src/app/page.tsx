"use client";

import { ChangeEvent, DragEvent, FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  CircleAlert,
  Copy,
  FileText,
  Gauge,
  Lightbulb,
  LoaderCircle,
  MessageCircleQuestion,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";

type Analysis = {
  score: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  improvements: string[];
  questions: string[];
  source?: "gemini" | "local";
  fallbackReason?: string;
};

const sampleResume = `Aarav Sharma
Computer Science student with projects in React and Python.

Skills: JavaScript, React, HTML, CSS, Python, SQL, Git, REST APIs
Projects: Built a task manager with React and a sentiment analysis model with Python.
Education: B.Tech Computer Science, 2026`;
const sampleJob = `Frontend Developer Intern
We are looking for a developer who can build accessible, responsive interfaces.

Requirements: React, TypeScript, Next.js, REST APIs, Git, testing, responsive design and communication.`;

function localAnalysis(resume: string, job: string, role: string): Analysis {
  const skills = ["React", "TypeScript", "Next.js", "JavaScript", "Python", "SQL", "Git", "REST APIs", "testing", "responsive design"];
  const resumeLower = resume.toLowerCase();
  const jobLower = job.toLowerCase();
  const requested = skills.filter((skill) => jobLower.includes(skill.toLowerCase()));
  const strengths = requested.filter((skill) => resumeLower.includes(skill.toLowerCase()));
  const gaps = requested.filter((skill) => !resumeLower.includes(skill.toLowerCase()));
  const score = requested.length ? Math.max(35, Math.round((strengths.length / requested.length) * 100)) : 62;

  return {
    source: "local",
    score,
    summary: `Your profile shows a ${score >= 70 ? "strong" : "promising"} starting point for the ${role || "target"} role. Focus on the missing skills below and make your project impact more measurable.`,
    strengths: strengths.length ? strengths : ["Clear technical foundation", "Hands-on project experience", "Relevant computer science education"],
    gaps: gaps.length ? gaps : ["Add role-specific tools from the job description", "Show testing or deployment experience"],
    improvements: ["Add numbers to project outcomes, such as speed, users, or accuracy.", "Put the most relevant skills and project near the top of your resume.", "Create one small project that demonstrates the highest-priority missing skill."],
    questions: [
      `Walk me through a project that best prepares you for this ${role || "role"}.`,
      "How would you build and test a responsive feature for this team?",
      "Tell me about a technical problem you faced and how you debugged it.",
      `How would you improve your experience with ${gaps[0] || "the most important requirement"}?`,
    ],
  };
}

/** Guards the UI against partial or oddly-typed AI responses. */
function normalize(result: Analysis): Analysis {
  const list = (value: unknown) => (Array.isArray(value) ? value.map((item) => String(item)).filter(Boolean) : []);
  const score = Number(result.score);
  return {
    ...result,
    score: Number.isFinite(score) ? Math.min(100, Math.max(0, Math.round(score))) : 0,
    summary: String(result.summary || ""),
    strengths: list(result.strengths),
    gaps: list(result.gaps),
    improvements: list(result.improvements),
    questions: list(result.questions),
  };
}

const loadingSteps = ["Reading your resume", "Parsing role requirements", "Mapping skills and gaps", "Drafting interview questions"];

export default function Home() {
  const [resume, setResume] = useState("");
  const [job, setJob] = useState("");
  const [role, setRole] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [uploading, setUploading] = useState<"resume" | "job" | "">("");
  const [error, setError] = useState("");
  const reportRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => setLoadingStep((step) => Math.min(step + 1, loadingSteps.length - 1)), 1500);
    return () => window.clearInterval(timer);
  }, [loading]);

  const fillSample = () => {
    setResume(sampleResume);
    setJob(sampleJob);
    setRole("Frontend Developer Intern");
    setResult(null);
    setError("");
  };

  const uploadPdf = async (file: File, target: "resume" | "job") => {
    setUploading(target);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/extract", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "PDF could not be read");
      if (target === "resume") setResume(data.text);
      else setJob(data.text);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "PDF could not be read");
    } finally {
      setUploading("");
    }
  };

  const analyze = async (event: FormEvent) => {
    event.preventDefault();
    if (!resume.trim() || !job.trim()) {
      setError("Add both your resume and the job description before analyzing.");
      return;
    }
    setLoadingStep(0);
    setLoading(true);
    setError("");
    if (window.matchMedia("(max-width: 900px)").matches) {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, job, role }),
      });
      if (!response.ok) throw new Error("Analysis failed");
      setResult(normalize(await response.json()));
    } catch {
      setResult(localAnalysis(resume, job, role));
      setError("AI service unavailable. Showing a local analysis instead.");
    } finally {
      setLoading(false);
      scrollRef.current?.scrollTo({ top: 0 });
    }
  };

  const resumeReady = Boolean(resume.trim());
  const jobReady = Boolean(job.trim());
  const readyCount = Number(resumeReady) + Number(jobReady);

  return (
    <div className="page">
      <div className="page-glow" aria-hidden="true" />
      <header className="site-header">
        <div className="r-w header-inner">
          <a className="brand" href="#top" aria-label="PrepMint home">
            <span className="brand-mark"><Image src="/icon.svg" alt="" width={32} height={32} priority /></span>
            <span className="brand-text">PrepMint<small>AI Placement Analyzer</small></span>
          </a>
          <div className="header-meta">
            <span className="header-chip"><span className="live-dot" /> Gemini powered</span>
            <span className="header-chip subtle"><ShieldCheck size={14} /> Fallback ready</span>
          </div>
        </div>
      </header>

      <main className="r-w main" id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><Sparkles size={14} /> Placement readiness, in one view</p>
            <h1>Know your fit <span>before you apply.</span></h1>
            <p className="hero-lede">Compare your resume with any job description. Get a match score, the skills you already bring, the gaps to close, and interview questions to rehearse.</p>
          </div>
          <div className="hero-side">
            <ol className="hero-steps">
              <li><span><FileText size={15} /></span>Add resume</li>
              <li><span><BriefcaseBusiness size={15} /></span>Add job post</li>
              <li><span><Gauge size={15} /></span>Get your report</li>
            </ol>
            <button className="btn btn-ghost" type="button" onClick={fillSample}><RefreshCw size={15} /> Try sample data</button>
          </div>
        </section>

        <form className="workbench" onSubmit={analyze} noValidate>
          <section className="panel panel-input" aria-labelledby="editor-title">
            <div className="panel-head">
              <span className="step-badge">1</span>
              <div className="panel-title">
                <p className="kicker">Your material</p>
                <h2 id="editor-title">Build your match brief</h2>
              </div>
              <span className={`progress-chip ${readyCount === 2 ? "is-ready" : ""}`}>
                <span className="progress-dots" aria-hidden="true"><i className={resumeReady ? "on" : ""} /><i className={jobReady ? "on" : ""} /></span>
                {readyCount}/2 required
              </span>
            </div>

            <div className="panel-body">
              <div className="role-field">
                <label htmlFor="role">Target role <span className="optional">Optional</span></label>
                <div className="input-wrap">
                  <Target size={17} aria-hidden="true" />
                  <input id="role" value={role} onChange={(event) => setRole(event.target.value)} placeholder="e.g. Backend Developer" autoComplete="off" />
                  {role && <button type="button" className="icon-btn" aria-label="Clear target role" onClick={() => setRole("")}><X size={15} /></button>}
                </div>
              </div>

              <DocumentField
                id="resume"
                label="Your resume"
                helper="Paste text or upload a text-based PDF"
                tone="mint"
                icon={<FileText size={18} />}
                value={resume}
                placeholder="Paste your resume here: skills, projects, education, experience…"
                uploading={uploading === "resume"}
                onChange={setResume}
                onFile={(file) => void uploadPdf(file, "resume")}
              />
              <DocumentField
                id="job"
                label="Job description"
                helper="The full job post, responsibilities and requirements"
                tone="amber"
                icon={<BriefcaseBusiness size={18} />}
                value={job}
                placeholder="Paste the complete job description, responsibilities and required skills…"
                uploading={uploading === "job"}
                onChange={setJob}
                onFile={(file) => void uploadPdf(file, "job")}
              />
            </div>

            <div className="panel-foot">
              {error && <p className="notice" role="alert"><CircleAlert size={16} /> <span>{error}</span></p>}
              <div className="foot-row">
                <p className="privacy-copy"><ShieldCheck size={16} /><span>Private session. Your files are only used to create this analysis.</span></p>
                <button className="btn btn-primary" disabled={loading || Boolean(uploading)}>
                  {loading ? <><LoaderCircle className="spin" size={18} /> Analyzing…</> : <>Analyze my fit <ArrowRight size={18} /></>}
                </button>
              </div>
            </div>
          </section>

          <section className="panel panel-report" ref={reportRef} aria-labelledby="analysis-title" aria-busy={loading}>
            <div className="panel-head">
              <span className="step-badge alt">2</span>
              <div className="panel-title">
                <p className="kicker">Role analysis</p>
                <h2 id="analysis-title">Your readiness report</h2>
              </div>
              {loading ? <span className="status-chip busy"><LoaderCircle className="spin" size={13} /> Analyzing</span> : result ? <SourcePill result={result} /> : <span className="status-chip">Waiting for input</span>}
            </div>
            <div className="report-scroll" ref={scrollRef} aria-live="polite">
              {loading ? <LoadingState step={loadingStep} /> : result ? <Results result={result} /> : <EmptyState resumeReady={resumeReady} jobReady={jobReady} roleReady={Boolean(role.trim())} />}
            </div>
          </section>
        </form>
      </main>

      <footer className="r-w site-footer">
        <span className="footer-brand"><Image src="/icon.svg" alt="" width={18} height={18} /> PrepMint</span>
        <span>Made for sharper placement prep</span>
        <span>Gemini AI with local fallback</span>
      </footer>
    </div>
  );
}

function DocumentField({ id, label, helper, tone, icon, value, placeholder, uploading, onChange, onFile }: { id: string; label: string; helper: string; tone: "mint" | "amber"; icon: ReactNode; value: string; placeholder: string; uploading: boolean; onChange: (value: string) => void; onFile: (file: File) => void }) {
  const [dragging, setDragging] = useState(false);
  const text = value.trim();
  const words = text ? text.split(/\s+/).length : 0;

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFile(file);
    event.target.value = "";
  };
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  };
  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    setDragging(true);
  };

  return (
    <div className={`doc-field doc-${tone} ${text ? "is-filled" : ""} ${dragging ? "is-dragging" : ""} ${uploading ? "is-uploading" : ""}`}>
      <div className="doc-head">
        <span className="doc-icon">{icon}</span>
        <div className="doc-label">
          <label htmlFor={id}>{label} <span className="req">{text ? <><Check size={12} /> Added</> : "Required"}</span></label>
          <span>{helper}</span>
        </div>
        <label className="upload-btn">
          {uploading ? <LoaderCircle className="spin" size={15} /> : <Upload size={15} />}
          <span>{uploading ? "Reading…" : <><span className="upload-long">Upload </span>PDF</>}</span>
          <input type="file" accept="application/pdf,.pdf" onChange={handleInput} disabled={uploading} aria-label={`Upload ${label} PDF`} />
        </label>
      </div>
      <div className="doc-input" onDragOver={handleDragOver} onDragLeave={() => setDragging(false)} onDrop={handleDrop}>
        <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} spellCheck={false} />
        {dragging && <div className="doc-overlay"><Upload size={20} /> Drop PDF to extract text</div>}
        {uploading && <div className="doc-overlay busy"><LoaderCircle className="spin" size={20} /> Extracting text from PDF…</div>}
      </div>
      <div className="doc-meta">
        <span>{text ? `${words.toLocaleString()} words · ${text.length.toLocaleString()} characters` : "Paste text, or drop a PDF onto the box"}</span>
        {text && <button type="button" className="text-btn" onClick={() => onChange("")}>Clear</button>}
      </div>
    </div>
  );
}

function SourcePill({ result }: { result: Analysis }) {
  const isAi = result.source === "gemini";
  return <span className={`status-chip ${isAi ? "ai" : "local"}`}>{isAi ? <Sparkles size={13} /> : <CircleAlert size={13} />}{isAi ? "Gemini AI" : "Local fallback"}</span>;
}

function EmptyState({ resumeReady, jobReady, roleReady }: { resumeReady: boolean; jobReady: boolean; roleReady: boolean }) {
  const checklist = [
    { label: "Resume added", done: resumeReady, optional: false },
    { label: "Job description added", done: jobReady, optional: false },
    { label: "Target role", done: roleReady, optional: true },
  ];
  const outputs = [
    { icon: <Gauge size={16} />, title: "Match score", text: "A 0–100 fit for this role" },
    { icon: <Check size={16} />, title: "Strengths", text: "What already works for you" },
    { icon: <TrendingUp size={16} />, title: "Skill gaps", text: "What to close next" },
    { icon: <MessageCircleQuestion size={16} />, title: "Interview prep", text: "Role-specific questions" },
  ];
  return (
    <div className="empty-state">
      <div className="empty-visual" aria-hidden="true">
        <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" className="ghost-track" /><circle cx="60" cy="60" r="50" className="ghost-arc" /></svg>
        <span>?</span>
      </div>
      <h3>Your report will appear here</h3>
      <p>Add your resume and a complete job description, then run the analysis. Everything stays in this panel.</p>
      <ul className="checklist">
        {checklist.map((item) => (
          <li key={item.label} className={item.done ? "done" : ""}>
            <span className="check-dot">{item.done && <Check size={12} />}</span>
            {item.label}
            {item.optional && <em>Optional</em>}
          </li>
        ))}
      </ul>
      <div className="output-grid">
        {outputs.map((item) => <div key={item.title}><span>{item.icon}</span><strong>{item.title}</strong><small>{item.text}</small></div>)}
      </div>
    </div>
  );
}

function LoadingState({ step }: { step: number }) {
  return (
    <div className="loading-state">
      <div className="loading-head">
        <div className="loading-orb"><Sparkles size={20} /></div>
        <div><h3>Analyzing your fit</h3><p>This usually takes a few seconds.</p></div>
      </div>
      <ol className="loading-steps">
        {loadingSteps.map((label, index) => (
          <li key={label} className={index < step ? "done" : index === step ? "active" : ""}>
            <span>{index < step ? <Check size={12} /> : index === step ? <LoaderCircle className="spin" size={12} /> : null}</span>
            {label}
          </li>
        ))}
      </ol>
      <div className="skeleton" aria-hidden="true">
        <div className="sk-hero"><i className="sk-ring" /><div><i /><i /><i /></div></div>
        <div className="sk-cols"><div><i /><i /><i /></div><div><i /><i /><i /></div></div>
        <div className="sk-lines"><i /><i /><i /></div>
      </div>
    </div>
  );
}

const sections = [
  { id: "report-overview", label: "Overview" },
  { id: "report-fit", label: "Strengths & gaps" },
  { id: "report-plan", label: "Next moves" },
  { id: "report-questions", label: "Interview" },
];

function Results({ result }: { result: Analysis }) {
  const score = result.score;
  const band = score >= 75 ? { label: "Strong match", tone: "strong" } : score >= 55 ? { label: "Good foundation", tone: "good" } : { label: "Growth opportunity", tone: "growth" };
  const circumference = 2 * Math.PI * 50;
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="results">
      <nav className="report-nav" aria-label="Report sections">
        {sections.map((section) => <button type="button" key={section.id} onClick={() => jump(section.id)}>{section.label}</button>)}
      </nav>

      <section id="report-overview" className={`score-hero band-${band.tone}`}>
        <div className="score-ring" role="img" aria-label={`Match score ${score} out of 100`}>
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="50" className="ring-track" />
            <circle cx="60" cy="60" r="50" className="ring-value" style={{ strokeDasharray: circumference, "--ring-offset": circumference * (1 - score / 100), "--ring-full": circumference } as React.CSSProperties} />
          </svg>
          <div><strong>{score}</strong><span>/ 100</span></div>
        </div>
        <div className="score-copy">
          <p className="score-kicker">Match score</p>
          <h3>{band.label}</h3>
          <div className="score-scale" aria-hidden="true">
            <span style={{ left: `${score}%` }} />
          </div>
          <div className="score-legend" aria-hidden="true"><span>Growth</span><span>Good</span><span>Strong</span></div>
          <div className="score-stats">
            <span><b>{result.strengths.length}</b> strengths</span>
            <span><b>{result.gaps.length}</b> gaps</span>
            <span><b>{result.questions.length}</b> questions</span>
          </div>
        </div>
      </section>

      {result.fallbackReason && <p className="fallback-note"><CircleAlert size={16} /> <span>AI is temporarily unavailable. This is a local estimate based on keyword matching.</span></p>}

      {result.summary && (
        <section className="report-section">
          <SectionTitle icon={<Sparkles size={15} />} tone="violet" title="AI summary" />
          <p className="summary">{result.summary}</p>
        </section>
      )}

      <section id="report-fit" className="fit-grid">
        <div className="fit-col positive">
          <SectionTitle icon={<Check size={15} />} tone="mint" title="Already in your corner" count={result.strengths.length} />
          <ul>{result.strengths.map((item, index) => <li key={`${index}-${item}`}><Check size={14} /><span>{item}</span></li>)}</ul>
        </div>
        <div className="fit-col warning">
          <SectionTitle icon={<Target size={15} />} tone="amber" title="Worth strengthening" count={result.gaps.length} />
          <ul>{result.gaps.map((item, index) => <li key={`${index}-${item}`}><TrendingUp size={14} /><span>{item}</span></li>)}</ul>
        </div>
      </section>

      <section id="report-plan" className="report-section">
        <SectionTitle icon={<Lightbulb size={15} />} tone="blue" title="Your next moves" subtitle="Concrete changes that raise your score" />
        <ol className="moves">{result.improvements.map((item, index) => <li key={`${index}-${item}`}><span>{index + 1}</span><p>{item}</p></li>)}</ol>
      </section>

      <section id="report-questions" className="report-section">
        <SectionTitle icon={<MessageCircleQuestion size={15} />} tone="violet" title="Interview rehearsal" subtitle="Practice answering these out loud before you apply" />
        <ol className="questions">{result.questions.map((question, index) => <QuestionRow key={`${index}-${question}`} index={index} question={question} />)}</ol>
      </section>
    </div>
  );
}

function SectionTitle({ icon, tone, title, subtitle, count }: { icon: ReactNode; tone: "mint" | "amber" | "blue" | "violet"; title: string; subtitle?: string; count?: number }) {
  return (
    <div className="section-title">
      <span className={`title-icon tone-${tone}`}>{icon}</span>
      <div><h3>{title}{count !== undefined && <span className="count">{count}</span>}</h3>{subtitle && <p>{subtitle}</p>}</div>
    </div>
  );
}

function QuestionRow({ index, question }: { index: number; question: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(question);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <li>
      <span className="q-num">Q{index + 1}</span>
      <p>{question}</p>
      <button type="button" className={`icon-btn copy ${copied ? "is-copied" : ""}`} onClick={copy} aria-label={copied ? "Copied" : `Copy question ${index + 1}`} title={copied ? "Copied" : "Copy question"}>
        {copied ? <Check size={15} /> : <Copy size={15} />}
      </button>
    </li>
  );
}
