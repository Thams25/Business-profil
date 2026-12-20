"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

export function SeedDemosButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSeed = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/businesses/seed-demos", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load demos");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col items-center gap-2">
      <button
        type="button"
        disabled={loading}
        onClick={handleSeed}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
      >
        <Sparkles className="h-4 w-4 text-amber-500" />
        {loading ? "Loading 3 Demo Templates…" : "Load 3 Thrissur Demo Profiles"}
      </button>
      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
    </div>
  );
}
