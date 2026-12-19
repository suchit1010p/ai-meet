import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { API_URL } from "../api";

export default function TopBar({ title, isConnected, onRetryConnection }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <h2 className="truncate text-lg font-semibold tracking-tight text-slate-900">
          {title || "New Meeting"}
        </h2>

        {isConnected ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Ready
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            Disconnected
          </span>
        )}
      </div>

      {!isConnected && (
        <div className="border-t border-red-200 bg-red-50 px-6 py-2.5 text-xs text-red-700">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
              <span>
                Unable to connect to backend server at <code className="font-mono font-semibold">{API_URL}</code>. Please ensure Django is running.
              </span>
            </div>
            <button
              type="button"
              onClick={onRetryConnection}
              className="inline-flex items-center gap-1 font-semibold text-red-800 underline underline-offset-2 hover:text-red-950 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              Retry Connection
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
