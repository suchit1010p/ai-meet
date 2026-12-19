import React from "react";
import { NotebookText, CheckCircle, HelpCircle } from "lucide-react";

export default function MeetingNotes({ notes }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <NotebookText className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Meeting Notes</h3>
          <p className="text-xs text-slate-500">Structured summary, key decisions, and open questions</p>
        </div>
      </div>

      {!notes ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center text-xs text-slate-400">
          No notes yet
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <h4 className="mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Summary
            </h4>
            <p className="text-sm leading-relaxed text-slate-800">
              {notes.summary || "No summary available."}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                <span>Key Decisions</span>
              </div>
              {notes.key_decisions?.length ? (
                <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-700">
                  {notes.key_decisions.map((decision, idx) => (
                    <li key={idx}>{decision}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400">None noted</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <HelpCircle className="h-3.5 w-3.5 text-amber-600" />
                <span>Open Questions</span>
              </div>
              {notes.open_questions?.length ? (
                <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-700">
                  {notes.open_questions.map((question, idx) => (
                    <li key={idx}>{question}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400">None noted</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
