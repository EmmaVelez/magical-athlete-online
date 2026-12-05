import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ALL_CUSTOM_RACER_LIST,
  RACER_LIST,
  TRACKS,
} from "@magical-athlete/game-data";
import type { GameMode } from "@magical-athlete/shared";
import {
  DEFAULT_SCORING_TABLE,
  trackSequenceForExpansion,
  type CreateGameInput,
} from "../game/api";

const MODES: Array<{
  id: GameMode;
  title: string;
  detail: string;
}> = [
  {
    id: "STANDARD",
    title: "Standard",
    detail: "3–6 players, one racer each per race.",
  },
  {
    id: "TWO_PLAYER",
    title: "Two player",
    detail: "2 players, two racers each per race.",
  },
  {
    id: "THREE_PLAYER_DOUBLE",
    title: "Three player double",
    detail: "3 players, two racers each per race.",
  },
];

const EXPANSION_SETS: Array<{
  id: "original" | "second_wind" | "combined";
  title: string;
  detail: string;
}> = [
  {
    id: "original",
    title: "Original",
    detail: "36 classic racers, Mild Mile & Wild Wilds tracks",
  },
  {
    id: "second_wind",
    title: "Second Wind",
    detail: "36 new racers, Whirly World & Twisty Twirl tracks",
  },
  {
    id: "combined",
    title: "Combined",
    detail: "72 racers, all four tracks in rotation",
  },
];

type ApiStatus = "checking" | "online" | "offline";

export function HomeScreen({
  creating,
  error,
  onCreate,
  onDismissError,
}: {
  creating: boolean;
  error: string | null;
  onCreate: (input: CreateGameInput) => void;
  onDismissError: () => void;
}) {
  const [mode, setMode] = useState<GameMode>("STANDARD");
  const [expansionSet, setExpansionSet] = useState<
    "original" | "second_wind" | "combined"
  >("original");
  const [standardCount, setStandardCount] = useState(3);
  const [names, setNames] = useState<string[]>([
    "Player 1",
    "Player 2",
    "Player 3",
    "Player 4",
    "Player 5",
    "Player 6",
  ]);
  const [botSeats, setBotSeats] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [query, setQuery] = useState("");
  const [customRacersEnabled, setCustomRacersEnabled] = useState(false);
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((response) => setApiStatus(response.ok ? "online" : "offline"))
      .catch(() => setApiStatus("offline"));
    return () => controller.abort();
  }, []);

  const playerCount =
    mode === "TWO_PLAYER"
      ? 2
      : mode === "THREE_PLAYER_DOUBLE"
        ? 3
        : standardCount;

  const filteredRacers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return RACER_LIST;
    return RACER_LIST.filter((racer) =>
      [racer.name, racer.abilityName, racer.summary]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(normalized)),
    );
  }, [query]);

  const verifiedCount = RACER_LIST.filter(
    (racer) => racer.verificationStatus === "VERIFIED",
  ).length;

  const trackSequence = trackSequenceForExpansion(expansionSet, 4);

  const updateName = (index: number, value: string) => {
    setNames((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });
  };

  const toggleBot = (index: number) => {
    if (index === 0) return;
    const turningOn = botSeats[index] !== true;
    setBotSeats((current) => {
      const next = [...current];
      next[index] = turningOn;
      return next;
    });
    setNames((current) => {
      const next = [...current];
      const humanDefault = `Player ${index + 1}`;
      const botDefault = `Bot ${index + 1}`;
      if (turningOn && next[index]?.trim() === humanDefault) {
        next[index] = botDefault;
      } else if (!turningOn && next[index]?.trim() === botDefault) {
        next[index] = humanDefault;
      }
      return next;
    });
  };

  const start = () => {
    const players = Array.from({ length: playerCount }, (_, index) => {
      const isBot = index > 0 && botSeats[index] === true;
      return {
        id: `player-${index + 1}`,
        name: isBot
          ? names[index]?.trim() || `Bot ${index + 1}`
          : names[index]?.trim() || `Player ${index + 1}`,
        type: isBot ? ("BOT" as const) : ("HUMAN" as const),
        ...(isBot ? { botDifficulty: "NORMAL" as const } : {}),
      };
    });
    onCreate({
      players,
      mode,
      trackSequence,
      scoringTable: DEFAULT_SCORING_TABLE,
      customRacersEnabled,
      seed:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : String(Date.now()),
      expansionSet,
    });
  };

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-[#102a43] text-white">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
            Playable vertical slice
          </p>
          <h1 className="text-3xl font-black sm:text-5xl">
            Magical Athlete Online
          </h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Server-authoritative rules with live ability decisions. Set up a
            hot-seat tournament and pass the device between players, or fill
            seats with Normal bots and play solo.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {error ? (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-bold">Start a game</h2>
            <p className="mt-1 text-sm text-slate-600">
              All players share this screen. The server owns every roll, move,
              and ability decision.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {MODES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMode(option.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    mode === option.id
                      ? "border-cyan-500 bg-cyan-50 ring-2 ring-cyan-200"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <p className="text-sm font-bold">{option.title}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {option.detail}
                  </p>
                </button>
              ))}
            </div>

            {mode === "STANDARD" ? (
              <label className="mt-5 block text-sm font-semibold">
                Player count
                <select
                  value={standardCount}
                  onChange={(event) =>
                    setStandardCount(Number(event.target.value))
                  }
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-200"
                >
                  {[3, 4, 5, 6].map((count) => (
                    <option key={count} value={count}>
                      {count} players
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <div className="mt-5">
              <label className="block text-sm font-semibold">
                Expansion Set
              </label>
              <div className="mt-1 grid gap-2 sm:grid-cols-3">
                {EXPANSION_SETS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setExpansionSet(option.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      expansionSet === option.id
                        ? "border-cyan-500 bg-cyan-50 ring-2 ring-cyan-200"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <p className="text-sm font-bold">{option.title}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {option.detail}
                    </p>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Track schedule: {trackSequence.join(" → ")}
              </p>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {Array.from({ length: playerCount }, (_, index) => (
                <label
                  key={index}
                  className="block text-xs font-semibold text-slate-500"
                >
                  <span className="flex items-center justify-between gap-2">
                    Player {index + 1}
                    <span className="flex items-center gap-1.5 font-normal text-slate-600">
                      <input
                        type="checkbox"
                        checked={botSeats[index] === true}
                        disabled={index === 0}
                        onChange={() => toggleBot(index)}
                        aria-label={`Player ${index + 1} is a bot`}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 disabled:opacity-40"
                      />
                      Bot
                    </span>
                  </span>
                  <input
                    value={names[index] ?? ""}
                    onChange={(event) => updateName(index, event.target.value)}
                    className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 shadow-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-200"
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Player 1 is the host. Mark any other seat as a Normal bot to play
              solo against the server-driven bot.
            </p>

            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <input
                type="checkbox"
                checked={customRacersEnabled}
                onChange={(event) =>
                  setCustomRacersEnabled(event.target.checked)
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-800">
                  Include custom fan cards
                </span>
                <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                  Adds {ALL_CUSTOM_RACER_LIST.length} fan-made racers to the
                  catalog; blocked cards are held back from the draft.
                </span>
              </span>
            </label>

            <button
              type="button"
              onClick={start}
              disabled={creating}
              className="mt-6 w-full rounded-xl bg-[#102a43] px-5 py-3 text-base font-bold text-white shadow-sm transition hover:bg-[#1f4a72] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? "Starting…" : "Start tournament"}
            </button>
            <p className="mt-3 text-xs text-slate-500">
              Four races:{" "}
              {trackSequence
                .map((trackId) => TRACKS[trackId]?.name ?? trackId)
                .join(", ")}
              . Scoring table is the current placeholder until chip values are
              verified.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            <StatusCard
              label="Original racers"
              value={`36`}
              detail="Verified and implemented"
            />
            <StatusCard
              label="Second Wind racers"
              value={`36`}
              detail="New expansion set"
            />
            <StatusCard
              label="Tracks"
              value={`${Object.keys(TRACKS).length}`}
              detail="All four layouts verified"
            />
            <StatusCard
              label="Rules API"
              value={apiStatus}
              detail="Game actions are server-owned"
            />
          </div>
        </section>

        <section className="mt-10" aria-labelledby="library-heading">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="library-heading" className="text-2xl font-bold">
                Racer registry
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                All {RACER_LIST.length} stable roster entries with verified card
                text and implemented ability handlers.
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
                transition={{
                  duration: 0.2,
                  delay: Math.min(index * 0.015, 0.3),
                }}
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
                  {racer.summary ??
                    "See the source-verification audit before implementing this card."}
                </p>
                <p className="mt-4 text-xs text-slate-400">
                  Card source: PDF page {racer.source.page}
                </p>
              </motion.article>
            ))}
          </div>
          {filteredRacers.length === 0 && (
            <p className="mt-8 rounded-lg bg-white p-6 text-center text-slate-600">
              No racers match “{query}”.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

function StatusCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-medium text-slate-500">{label}</h2>
      <p className="mt-2 text-2xl font-black capitalize">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </article>
  );
}
