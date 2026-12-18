"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Select } from "@/components/ui/primitives";

/* Minimal Web Speech API typings (not in lib.dom). */
interface SRResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface SREvent {
  resultIndex: number;
  results: ArrayLike<SRResult>;
}
interface SR {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type SRCtor = new () => SR;

const LANGS = [
  { code: "en-IN", label: "English (India)" },
  { code: "en-US", label: "English (US)" },
  { code: "hi-IN", label: "Hindi" },
];

function getCtor(): SRCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

type State = "idle" | "listening" | "stopped" | "denied" | "error";

/**
 * Microphone button using the browser Web Speech API. Interim words are appended to the text box
 * via onText(base + transcript); when listening ends, onDone(finalText) lets the parent run the extractor.
 */
export function VoiceInput({
  getText,
  onText,
  onDone,
}: {
  getText: () => string;
  onText: (t: string) => void;
  onDone: (t: string) => void;
}) {
  const supported = useSyncExternalStore(
    () => () => {},
    () => !!getCtor(),
    () => true,
  );
  const [lang, setLang] = useState("en-IN");
  const [state, setState] = useState<State>("idle");
  const rec = useRef<SR | null>(null);
  const latest = useRef("");

  useEffect(() => () => rec.current?.stop(), []);

  const start = () => {
    const Ctor = getCtor();
    if (!Ctor) return;
    const base = getText().trimEnd();
    const r = new Ctor();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    latest.current = base;
    r.onresult = (e) => {
      let spoken = "";
      for (let i = 0; i < e.results.length; i++) spoken += e.results[i][0].transcript;
      latest.current = [base, spoken.trim()].filter(Boolean).join(" ");
      onText(latest.current);
    };
    r.onerror = (e) => setState(e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied" : "error");
    r.onend = () => {
      rec.current = null;
      setState((s) => (s === "denied" || s === "error" ? s : "stopped"));
      onDone(latest.current);
    };
    rec.current = r;
    setState("listening");
    try {
      r.start();
    } catch {
      setState("error");
    }
  };
  const stop = () => rec.current?.stop();

  const listening = state === "listening";
  const message = !supported
    ? "Voice input works in Chrome and Edge"
    : {
        idle: "",
        listening: "Listening... speak now",
        stopped: "Stopped. Fields updated from what you said.",
        denied: "Microphone permission was denied. Allow it in the browser address bar and try again.",
        error: "Voice input hit a problem. Try again or type instead.",
      }[state];

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={!supported}
        aria-pressed={listening}
        aria-label={listening ? "Stop voice input" : "Start voice input"}
        onClick={listening ? stop : start}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo disabled:cursor-not-allowed disabled:opacity-40 ${
          listening ? "animate-pulse bg-red-600 text-white" : "bg-black/[0.06] text-[#1d1d1f] hover:bg-black/[0.1]"
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <rect x="9" y="3" width="6" height="12" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" strokeLinecap="round" />
        </svg>
      </button>
      <Select
        aria-label="Voice language"
        value={lang}
        disabled={listening || !supported}
        onChange={(e) => setLang(e.target.value)}
        className="!w-auto"
      >
        {LANGS.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </Select>
      <p role="status" aria-live="polite" className="text-sm text-muted">
        {message}
      </p>
      <p className="w-full text-xs text-muted">
        Voice is handled by your browser&apos;s speech service. Audio never reaches our app code.
      </p>
    </div>
  );
}
