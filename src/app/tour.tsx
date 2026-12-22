"use client";

import { CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { tourSteps, voiceVersion } from "./tour-script";

const audioUrl = (index: number) => `/api/tts?step=${index}&v=${voiceVersion(tourSteps[index].voice)}`;

const steps = tourSteps;

const CARD_W = 360;
const GAP = 16;
const CARD_SPACE = 260;

/** Picks the most natural-sounding English voice the browser offers. */
function pickVoice(voices: SpeechSynthesisVoice[]) {
  const english = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const rank = (voice: SpeechSynthesisVoice) => {
    const name = voice.name.toLowerCase();
    let score = 0;
    if (/natural|neural|online/.test(name)) score += 40;
    if (/google/.test(name)) score += 25;
    if (/aria|jenny|neerja|samantha|ava|allison|libby|sonia/.test(name)) score += 15;
    if (voice.lang.toLowerCase() === "en-in") score += 8;
    if (voice.lang.toLowerCase() === "en-us" || voice.lang.toLowerCase() === "en-gb") score += 5;
    return score;
  };
  return english.sort((a, b) => rank(b) - rank(a))[0];
}

export default function Tour({ open, onClose, onTrySample }: { open: boolean; onClose: () => void; onTrySample: () => void }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [viewport, setViewport] = useState({ w: 1200, h: 800, top: 0 });
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const voices = useRef<SpeechSynthesisVoice[]>([]);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  const audio = useRef<HTMLAudioElement | null>(null);
  const preloaded = useRef(new Map<number, HTMLAudioElement>());

  const stopVoice = () => {
    if (audio.current) { audio.current.pause(); audio.current = null; }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  const close = useCallback(() => {
    stopVoice();
    setIndex(0);
    onClose();
  }, [onClose]);

  // Load voices (they arrive asynchronously in Chrome).
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => { voices.current = window.speechSynthesis.getVoices(); };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  // Narrate each step with the PrepMint voice; fall back to the browser's voice if it's unavailable.
  useEffect(() => {
    if (!open || muted) return;
    let cancelled = false;
    const browserVoice = () => {
      if (cancelled || !("speechSynthesis" in window)) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(step.voice);
      const voice = pickVoice(voices.current.length ? voices.current : synth.getVoices());
      if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
      utterance.rate = 1.02;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      synth.speak(utterance);
    };
    const player = preloaded.current.get(index) ?? new Audio(audioUrl(index));
    preloaded.current.delete(index);
    player.onplaying = () => setSpeaking(true);
    player.onpause = () => setSpeaking(false);
    player.onended = () => setSpeaking(false);
    player.onerror = () => { setSpeaking(false); browserVoice(); };
    audio.current = player;
    const timer = window.setTimeout(() => {
      player.currentTime = 0;
      player.play().catch(() => { if (!cancelled) browserVoice(); });
    }, 200);
    // Warm up the next line so it starts instantly.
    if (index + 1 < steps.length && !preloaded.current.has(index + 1)) {
      const next = new Audio(audioUrl(index + 1));
      next.preload = "auto";
      preloaded.current.set(index + 1, next);
    }
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      player.pause();
      player.onerror = null;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [open, index, muted, step]);

  // Bring the target into view, then keep the spotlight glued to it.
  useEffect(() => {
    if (!open) return;
    const target = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
    const headerBottom = () => Math.max(0, document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0);
    if (target) {
      // Scroll so the target sits below the sticky header: centred if it fits, otherwise top-aligned.
      const r = target.getBoundingClientRect();
      const top = headerBottom();
      const room = window.innerHeight - top;
      // Centre the target with room for the tour card below it; if both do not fit, pin it just under the header.
      const offset = r.height + 44 + CARD_SPACE < room ? (room - r.height - CARD_SPACE) / 2 : 24;
      window.scrollTo({ top: window.scrollY + r.top - top - offset, behavior: "smooth" });
    }
    let frame = 0;
    let last = "";
    const track = () => {
      // Only re-render when the target or viewport actually moved, not on every frame.
      const r = target ? target.getBoundingClientRect() : null;
      const top = headerBottom();
      const key = `${window.innerWidth},${window.innerHeight},${Math.round(top)},${r ? [r.top, r.left, r.width, r.height].map(Math.round).join(",") : ""}`;
      if (key !== last) {
        last = key;
        setViewport({ w: window.innerWidth, h: window.innerHeight, top });
        setRect(r);
      }
      frame = requestAnimationFrame(track);
    };
    frame = requestAnimationFrame(track);
    cardRef.current?.focus({ preventScroll: true });
    return () => cancelAnimationFrame(frame);
  }, [open, index, step.target]);

  // Keyboard: Esc closes, arrows move between steps.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") setIndex((value) => Math.min(value + 1, steps.length - 1));
      if (event.key === "ArrowLeft") setIndex((value) => Math.max(value - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  const pad = 10;
  // Keep the spotlight inside the visible area under the header.
  const holeTop = rect ? Math.max(rect.top - pad, viewport.top + 8) : 0;
  const holeBottom = rect ? Math.min(rect.bottom + pad, viewport.h - 8) : 0;
  const hole = rect
    ? { top: holeTop, left: rect.left - pad, width: rect.width + pad * 2, height: Math.max(0, holeBottom - holeTop) }
    : { top: viewport.h / 2, left: viewport.w / 2, width: 0, height: 0 };

  const cardW = Math.min(CARD_W, viewport.w - 24);
  let cardStyle: CSSProperties;
  if (!rect) {
    cardStyle = { top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: cardW };
  } else {
    const left = Math.min(Math.max(rect.left, 12), viewport.w - cardW - 12);
    const below = viewport.h - (hole.top + hole.height);
    if (below > 280) cardStyle = { top: hole.top + hole.height + GAP, left, width: cardW };
    else if (hole.top - viewport.top > 280) cardStyle = { top: hole.top - GAP, left, width: cardW, transform: "translateY(-100%)" };
    else if (hole.left - GAP - 12 >= cardW) cardStyle = { top: hole.top, left: hole.left - GAP - cardW, width: cardW };
    else if (viewport.w - (hole.left + hole.width) - GAP - 12 >= cardW) cardStyle = { top: hole.top, left: hole.left + hole.width + GAP, width: cardW };
    else cardStyle = { bottom: 20, left: (viewport.w - cardW) / 2, width: cardW };
  }

  const next = () => (last ? close() : setIndex(index + 1));
  const toggleMute = () => {
    if (!muted) stopVoice();
    setMuted(!muted);
  };

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="tour-catcher" />
      <div className={`tour-hole ${rect ? "" : "is-center"}`} style={hole} />
      <div className="tour-card" ref={cardRef} tabIndex={-1} style={cardStyle} key={index}>
        <div className="tour-top">
          <span className="tour-step"><Sparkles size={13} /> Step {index + 1} of {steps.length}</span>
          <div className="tour-tools">
            <button type="button" className={`tour-icon ${speaking && !muted ? "is-speaking" : ""}`} onClick={toggleMute} aria-label={muted ? "Turn voice on" : "Mute voice"} title={muted ? "Turn voice on" : "Mute voice"}>
              {muted ? <VolumeX size={15} /> : <><Volume2 size={15} /><span className="eq" aria-hidden="true"><i /><i /><i /></span></>}
            </button>
            <button type="button" className="tour-icon" onClick={close} aria-label="Close tour"><X size={15} /></button>
          </div>
        </div>
        <h3 id="tour-title">{step.title}</h3>
        <p>{step.text}</p>
        <div className="tour-progress" aria-hidden="true">
          {steps.map((item, dot) => <i key={item.title} className={dot === index ? "on" : dot < index ? "done" : ""} />)}
        </div>
        <div className="tour-actions">
          {index > 0 ? <button type="button" className="tour-btn ghost" onClick={() => setIndex(index - 1)}><ArrowLeft size={15} /> Back</button> : <button type="button" className="tour-btn ghost" onClick={close}>Skip tour</button>}
          {last ? (
            <div className="tour-final">
              <button type="button" className="tour-btn ghost" onClick={close}><Check size={15} /> Done</button>
              <button type="button" className="tour-btn primary" onClick={() => { close(); onTrySample(); }}><Sparkles size={15} /> Try sample now</button>
            </div>
          ) : (
            <button type="button" className="tour-btn primary" onClick={next}>{index === 0 ? "Start" : "Next"} <ArrowRight size={15} /></button>
          )}
        </div>
      </div>
    </div>
  );
}
