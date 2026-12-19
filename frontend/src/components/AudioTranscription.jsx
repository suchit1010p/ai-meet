import React from "react";
import { AudioLines, Loader2 } from "lucide-react";

export default function AudioTranscription({ hasAudio, isTranscribing, onTranscribe }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <AudioLines className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Audio Transcription</h3>
          <p className="text-xs text-slate-500">Transcribe uploaded or recorded audio with Groq Whisper</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onTranscribe}
        disabled={!hasAudio || isTranscribing}
        className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
      >
        {isTranscribing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        <span>{isTranscribing ? "Transcribing…" : "Generate Transcripts"}</span>
      </button>
    </section>
  );
}
