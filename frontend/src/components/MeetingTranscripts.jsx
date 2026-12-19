import React from "react";
import { MessageSquareText } from "lucide-react";

export default function MeetingTranscripts({ transcripts }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <MessageSquareText className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Meeting Transcripts</h3>
          <p className="text-xs text-slate-500">Generated text from your meeting audio</p>
        </div>
      </div>

      {transcripts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center text-xs text-slate-400">
          No transcripts yet
        </div>
      ) : (
        <div className="space-y-3">
          {transcripts.map((t, index) => (
            <div key={t.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-semibold text-slate-600">Transcript #{index + 1}</span>
                <span>{new Date(t.created_at).toLocaleString()}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{t.text}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
