import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { RACER_LIST, TRACKS } from "@magical-athlete/game-data";

type ApiStatus = "checking" | "online" | "offline";

export default function App() {
  const [query, setQuery] = useState("");
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((response) => setApiStatus(response.ok ? "online" : "offline"))
      .catch(() => setApiStatus("offline"));
    return () => controller.abort();
  }, []);

  const filteredRacers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return RACER_LIST;
    return RACER_LIST.filter((racer) =>
      [racer.name, racer.abilityName, racer.summary]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(normalized))
    );
  }, [query]);

  const verifiedCount = RACER_LIST.filter(
    (racer) => racer.verificationStatus === "VERIFIED"
  ).length;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-[#102a43] text-white">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
            Foundation milestone
          </p>
          <h1 className="text-3xl font-black sm:text-5xl">Magical Athlete Online</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Server-authoritative rules, verified source data, and deterministic tests come first.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <section className="grid gap-4 sm:grid-cols-3" aria-label="Project status">
          <StatusCard label="Original racers" value={`${RACER_LIST.length}`} detail={`${verifiedCount} verified`} />
          <StatusCard label="Tracks" value={`${Object.keys(TRACKS).length}`} detail="Geometry not yet verified" />
          <StatusCard label="Rules API" value={apiStatus} detail="Game actions remain server-owned" />
        </section>

        <section className="mt-10" aria-labelledby="library-heading">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="library-heading" className="text-2xl font-bold">Racer registry</h2>
              <p className="mt-1 text-sm text-slate-600">
                All 36 stable roster entries. Cards remain disabled until source audit and ability tests pass.
              </p>
            </div>
            <label className="block">
              <span className="sr-only">Search racers</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search racers or abilities"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-200 sm:w-72"
              />
            </label>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredRacers.map((racer, index) => (
              <motion.article
                key={racer.id}
                data-testid="racer-card"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(index * 0.015, 0.3) }}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold">{racer.name}</h3>
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                    {racer.verificationStatus.toLowerCase()}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-cyan-800">
                  {racer.abilityName ?? "Ability awaiting transcription"}
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {racer.summary ?? "See the source-verification audit before implementing this card."}
                </p>
                <p className="mt-4 text-xs text-slate-400">Card source: PDF page {racer.source.page}</p>
              </motion.article>
            ))}
          </div>
          {filteredRacers.length === 0 && (
            <p className="mt-8 rounded-lg bg-white p-6 text-center text-slate-600">No racers match “{query}”.</p>
          )}
        </section>
      </div>
    </main>
  );
}

function StatusCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-medium text-slate-500">{label}</h2>
      <p className="mt-2 text-2xl font-black capitalize">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </article>
  );
}
