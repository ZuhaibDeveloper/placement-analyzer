"use client";

import { ChangeEvent, CSSProperties, DragEvent, FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Tour from "./tour";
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
  Lock,
  MessageCircleQuestion,
  Play,
  Radar,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  X,
  Zap,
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
const orbitSkills = ["React", "TypeScript", "SQL", "System design", "Next.js", "Python", "Git", "REST APIs"];
const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

/** Moves a soft light under the cursor on every `.spot` surface. */
function useSpotlight() {
  useEffect(() => {
    let frame = 0;
    const move = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        document.querySelectorAll<HTMLElement>(".spot, .glow-track").forEach((element) => {
          const rect = element.getBoundingClientRect();
          element.style.setProperty("--mx", `${event.clientX - rect.left}px`);
          element.style.setProperty("--my", `${event.clientY - rect.top}px`);
        });
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);
}

/** Buttons marked `.magnetic` lean gently toward the cursor. */
function useMagnetic() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let active: HTMLElement | null = null;
    const reset = (element: HTMLElement) => {
      element.style.setProperty("--tx", "0px");
      element.style.setProperty("--ty", "0px");
    };
    const move = (event: PointerEvent) => {
      const element = (event.target as Element | null)?.closest?.<HTMLElement>(".magnetic") ?? null;
      if (active && active !== element) reset(active);
      active = element;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      element.style.setProperty("--tx", `${(event.clientX - rect.left - rect.width / 2) * 0.16}px`);
      element.style.setProperty("--ty", `${(event.clientY - rect.top - rect.height / 2) * 0.28}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
}

/** Reveals `.on-scroll` elements the first time they enter the viewport. */
function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    document.querySelectorAll(".on-scroll").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}

function useCountUp(target: number, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = reduce ? 1 : Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 4))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

export default function Home() {
  const [resume, setResume] = useState("");
  const [job, setJob] = useState("");
  const [role, setRole] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [uploading, setUploading] = useState<"resume" | "job" | "">("");
  const [error, setError] = useState("");
  const [tourOpen, setTourOpen] = useState(false);
  const reportRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useSpotlight();
  useMagnetic();
  useScrollReveal();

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
    document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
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
      <div className="backdrop" aria-hidden="true">
        <div className="aurora a1" />
        <div className="aurora a2" />
        <div className="aurora a3" />
        <div className="grid-lines" />
        <div className="noise" />
      </div>

      <header className="site-header reveal" style={delay(0)}>
        <div className="r-w header-inner">
          <a className="brand" href="#top" aria-label="PrepMint home">
            <span className="brand-mark"><Image src="/icon.svg" alt="" width={34} height={34} priority /></span>
            <span className="brand-text"><span className="wordmark">Prep<em>Mint</em></span><small>AI Placement Analyzer</small></span>
          </a>
          <div className="header-meta">
            <span className="header-chip"><span className="live-dot" /> Powered by Gemini</span>
            <a className="header-cta magnetic" href="#workspace"><span>Open workspace</span> <ArrowRight size={14} /></a>
          </div>
        </div>
      </header>

      <main className="r-w main" id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="badge reveal" style={delay(0.1)}><span className="badge-tag"><Zap size={12} /> New</span> AI resume-to-role matching, in seconds</p>
            <h1 aria-label="Know your fit before you apply.">
              {["Know", "your", "fit"].map((word, index) => <span key={word} className="word" style={delay(0.18 + index * 0.08)}>{word}</span>)}
              <br />
              {["before", "you", "apply."].map((word, index) => <span key={word} className="word accent" style={delay(0.42 + index * 0.08)}>{word}</span>)}
            </h1>
            <p className="hero-lede reveal" style={delay(0.7)}>Drop in your resume and any job post. PrepMint scores your match, shows what already works, maps the gaps to close and writes interview questions for that exact role.</p>
            <div className="hero-actions reveal" style={delay(0.82)}>
              <button className="btn btn-primary magnetic glow-track" type="button" onClick={() => setTourOpen(true)}><Play size={16} className="lead" fill="currentColor" /> Take the guided tour <ArrowRight size={17} className="arrow" /></button>
              <button className="btn btn-glass magnetic glow-track" type="button" onClick={fillSample} data-tour="sample"><RefreshCw size={16} className="lead" /> Try sample data</button>
            </div>
            <ul className="hero-stats reveal" style={delay(0.95)}>
              <li><strong>0–100</strong><span>match score</span></li>
              <li><strong>6</strong><span>insight types</span></li>
              <li><strong>PDF</strong><span>or pasted text</span></li>
            </ul>
          </div>

          <div className="hero-visual reveal-scale" style={delay(0.35)} aria-hidden="true">
            <div className="orbit-glow" />
            <div className="orbit o1" />
            <div className="orbit o2" />
            <div className="orbit-track">
              {orbitSkills.map((skill, index) => (
                <span key={skill} className="orbit-item" style={{ "--a": `${(360 / orbitSkills.length) * index}deg` } as CSSProperties}>
                  <span className={`orbit-chip ${index % 3 === 2 ? "gap" : ""}`}>{index % 3 === 2 ? <TrendingUp size={11} /> : <Check size={11} />}{skill}</span>
                </span>
              ))}
            </div>
            <div className="orbit-core">
              <svg viewBox="0 0 120 120">
                <defs>
                  <linearGradient id="heroGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#7cf5c0" /><stop offset="100%" stopColor="#22d3a6" /></linearGradient>
                </defs>
                <circle cx="60" cy="60" r="50" className="core-track" />
                <circle cx="60" cy="60" r="50" className="core-value" />
              </svg>
              <div className="core-copy"><strong>87</strong><span>Strong match</span></div>
            </div>
            <div className="float-card fc1"><span className="fc-icon mint"><Check size={13} /></span><div><b>React, REST APIs</b><small>Matched skills</small></div></div>
            <div className="float-card fc2"><span className="fc-icon amber"><TrendingUp size={13} /></span><div><b>Add TypeScript</b><small>Top gap to close</small></div></div>
            <div className="float-card fc3"><span className="fc-icon violet"><MessageCircleQuestion size={13} /></span><div><b>4 questions</b><small>Ready to rehearse</small></div></div>
          </div>
        </section>

        <form className="workbench reveal" style={delay(1.05)} id="workspace" onSubmit={analyze} noValidate>
          <section className="panel panel-input spot" aria-labelledby="editor-title">
            <div className="panel-head">
              <span className="step-badge">01</span>
              <div className="panel-title">
                <p className="kicker">Your material</p>
                <h2 id="editor-title">Build your match brief</h2>
              </div>
              <span className={`progress-chip ${readyCount === 2 ? "is-ready" : ""}`}>
                <span className="progress-ring" style={{ "--p": readyCount / 2 } as CSSProperties} aria-hidden="true" />
                {readyCount}/2 ready
              </span>
            </div>

            <div className="panel-body">
              <div className="role-field" data-tour="role">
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
                <p className="privacy-copy"><Lock size={14} /><span>Private session. Your files are only used to create this analysis.</span></p>
                <button data-tour="analyze" className={`btn btn-primary btn-analyze magnetic glow-track ${readyCount === 2 ? "is-ready" : ""}`} disabled={loading || Boolean(uploading)}>
                  {loading ? <><LoaderCircle className="spin" size={18} /> Analyzing…</> : <><Sparkles size={17} className="lead" /> {result ? "Analyze again" : "Analyze my fit"} <ArrowRight size={17} className="arrow" /></>}
                </button>
              </div>
            </div>
          </section>

          <section className="panel panel-report spot" data-tour="report" ref={reportRef} aria-labelledby="analysis-title" aria-busy={loading}>
            <div className="panel-head">
              <span className="step-badge alt">02</span>
              <div className="panel-title">
                <p className="kicker alt">Role analysis</p>
                <h2 id="analysis-title">Your readiness report</h2>
              </div>
              {loading ? <span className="status-chip busy"><LoaderCircle className="spin" size={13} /> Analyzing</span> : result ? <SourcePill result={result} /> : <span className="status-chip">Standing by</span>}
            </div>
            <div className="report-scroll" ref={scrollRef} aria-live="polite">
              {loading ? <LoadingState step={loadingStep} /> : result ? <Results result={result} /> : <EmptyState resumeReady={resumeReady} jobReady={jobReady} roleReady={Boolean(role.trim())} />}
            </div>
          </section>
        </form>

        <section className="feature-strip">
          {[
            { icon: <Gauge size={18} />, title: "Honest match score", text: "A 0–100 read on how your resume lines up with the role." },
            { icon: <Radar size={18} />, title: "Gap radar", text: "The exact skills and signals the recruiter will look for." },
            { icon: <Lightbulb size={18} />, title: "Next three moves", text: "Concrete edits and projects that raise your score." },
            { icon: <ShieldCheck size={18} />, title: "Always answers", text: "Gemini AI, with a local fallback when AI is busy." },
          ].map((item, index) => (
            <div key={item.title} className="feature spot on-scroll" style={delay(index * 0.09)}>
              <span>{item.icon}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </section>
      </main>

      <Tour open={tourOpen} onClose={() => setTourOpen(false)} onTrySample={fillSample} />

      <footer className="r-w site-footer">
        <span className="footer-brand"><Image src="/icon.svg" alt="" width={22} height={22} /> <span className="wordmark">Prep<em>Mint</em></span></span>
        <span>Made for sharper placement prep</span>
        <span className="footer-tech"><Sparkles size={13} /> Powered by Gemini AI</span>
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
    <div data-tour={id} className={`doc-field doc-${tone} ${text ? "is-filled" : ""} ${dragging ? "is-dragging" : ""} ${uploading ? "is-uploading" : ""}`}>
      <div className="doc-head">
        <span className="doc-icon">{icon}</span>
        <div className="doc-label">
          <label htmlFor={id}>{label} <span className="req">{text ? <><Check size={11} /> Added</> : "Required"}</span></label>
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
        {uploading && <div className="doc-overlay busy"><span className="scan-line" /><LoaderCircle className="spin" size={20} /> Extracting text from PDF…</div>}
      </div>
      <div className="doc-meta">
        <span>{text ? `${words.toLocaleString()} words · ${text.length.toLocaleString()} chars` : "Paste text, or drop a PDF onto the box"}</span>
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
  return (
    <div className="empty-state">
      <div className="radar" aria-hidden="true">
        <span className="radar-sweep" />
        <i className="blip b1" /><i className="blip b2" /><i className="blip b3" />
        <span className="radar-core"><Radar size={22} /></span>
      </div>
      <h3>Ready when you are</h3>
      <p>Add your resume and a job description. Your score, strengths, gaps and interview prep will land right here.</p>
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
        <div><span className="mint"><Gauge size={15} /></span>Match score</div>
        <div><span className="mint"><Check size={15} /></span>Strengths</div>
        <div><span className="amber"><TrendingUp size={15} /></span>Skill gaps</div>
        <div><span className="violet"><MessageCircleQuestion size={15} /></span>Interview prep</div>
      </div>
    </div>
  );
}

function LoadingState({ step }: { step: number }) {
  return (
    <div className="loading-state">
      <div className="scanner" aria-hidden="true">
        <div className="scan-doc">
          <i /><i /><i /><i /><i /><i />
        </div>
        <span className="scan-beam" />
      </div>
      <h3>Analyzing your fit</h3>
      <p className="loading-sub">{loadingSteps[step]}…</p>
      <div className="loading-bar"><span style={{ width: `${((step + 1) / loadingSteps.length) * 100}%` }} /></div>
      <ol className="loading-steps">
        {loadingSteps.map((label, index) => (
          <li key={label} className={index < step ? "done" : index === step ? "active" : ""}>
            <span>{index < step ? <Check size={12} /> : index === step ? <LoaderCircle className="spin" size={12} /> : null}</span>
            {label}
          </li>
        ))}
      </ol>
    </div>
  );
}

const sections = [
  { id: "report-overview", label: "Score" },
  { id: "report-fit", label: "Strengths & gaps" },
  { id: "report-plan", label: "Next moves" },
  { id: "report-questions", label: "Interview" },
];

function Results({ result }: { result: Analysis }) {
  const score = result.score;
  const shown = useCountUp(score);
  const band = score >= 75 ? { label: "Strong match", tone: "strong" } : score >= 55 ? { label: "Good foundation", tone: "good" } : { label: "Growth opportunity", tone: "growth" };
  const circumference = 2 * Math.PI * 50;
  const totalSkills = result.strengths.length + result.gaps.length;
  const coverage = totalSkills ? Math.round((result.strengths.length / totalSkills) * 100) : 0;
  const jump = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const box = target.closest<HTMLElement>(".report-scroll");
    // Desktop: the report scrolls inside its panel, so keep the page still.
    if (box && getComputedStyle(box).overflowY !== "visible" && box.scrollHeight > box.clientHeight) box.scrollTo({ top: target.offsetTop - 62, behavior: "smooth" });
    else target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="results">
      <nav className="report-nav" aria-label="Report sections">
        {sections.map((section) => <button type="button" key={section.id} onClick={() => jump(section.id)}>{section.label}</button>)}
      </nav>

      <div className="bento">
        <section id="report-overview" className={`tile tile-score band-${band.tone}`} style={delay(0)}>
          <div className="score-ring" role="img" aria-label={`Match score ${score} out of 100`}>
            <svg viewBox="0 0 120 120">
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" className="sg-a" /><stop offset="100%" className="sg-b" /></linearGradient>
              </defs>
              <circle cx="60" cy="60" r="50" className="ring-track" />
              <circle cx="60" cy="60" r="50" className="ring-value" style={{ strokeDasharray: circumference, "--ring-offset": circumference * (1 - score / 100), "--ring-full": circumference } as CSSProperties} />
            </svg>
            <div><strong>{shown}</strong><span>/ 100</span></div>
          </div>
          <div className="score-copy">
            <p className="tile-kicker">Match score</p>
            <h3>{band.label}</h3>
            <div className="score-scale" aria-hidden="true"><span style={{ left: `${score}%` }} /></div>
            <div className="score-legend" aria-hidden="true"><span>Growth</span><span>Good</span><span>Strong</span></div>
            <div className="score-stats">
              <span><b>{result.strengths.length}</b> strengths</span>
              <span><b>{result.gaps.length}</b> gaps</span>
              <span><b>{coverage}%</b> coverage</span>
            </div>
          </div>
        </section>

        {result.fallbackReason && <p className="fallback-note tile-wide"><CircleAlert size={16} /> <span>AI is temporarily unavailable. This is a local estimate based on keyword matching.</span></p>}

        {result.summary && (
          <section className="tile tile-wide" style={delay(0.08)}>
            <TileTitle icon={<Sparkles size={15} />} tone="violet" title="AI summary" />
            <p className="summary">{result.summary}</p>
          </section>
        )}

        <section id="report-fit" className="tile tile-fit positive" style={delay(0.16)}>
          <TileTitle icon={<Check size={15} />} tone="mint" title="In your corner" count={result.strengths.length} />
          <ul>{result.strengths.map((item, index) => <li key={`${index}-${item}`}><Check size={14} /><span>{item}</span></li>)}</ul>
        </section>
        <section className="tile tile-fit warning" style={delay(0.22)}>
          <TileTitle icon={<Target size={15} />} tone="amber" title="Worth strengthening" count={result.gaps.length} />
          <ul>{result.gaps.map((item, index) => <li key={`${index}-${item}`}><TrendingUp size={14} /><span>{item}</span></li>)}</ul>
        </section>

        <section id="report-plan" className="tile tile-wide" style={delay(0.3)}>
          <TileTitle icon={<Lightbulb size={15} />} tone="sky" title="Your next moves" subtitle="Concrete changes that raise your score" />
          <ol className="moves">{result.improvements.map((item, index) => <li key={`${index}-${item}`}><span>{index + 1}</span><p>{item}</p></li>)}</ol>
        </section>

        <section id="report-questions" className="tile tile-wide" style={delay(0.38)}>
          <TileTitle icon={<MessageCircleQuestion size={15} />} tone="violet" title="Interview rehearsal" subtitle="Practice answering these out loud before you apply" />
          <ol className="questions">{result.questions.map((question, index) => <QuestionRow key={`${index}-${question}`} index={index} question={question} />)}</ol>
        </section>
      </div>
    </div>
  );
}

function TileTitle({ icon, tone, title, subtitle, count }: { icon: ReactNode; tone: "mint" | "amber" | "sky" | "violet"; title: string; subtitle?: string; count?: number }) {
  return (
    <div className="tile-title">
      <span className={`title-icon ${tone}`}>{icon}</span>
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
