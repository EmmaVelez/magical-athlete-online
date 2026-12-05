import { useEffect, useMemo, useRef, type ReactNode } from "react";
import type { GameView, PlayerState } from "@magical-athlete/shared";
import { TWIST_CARDS } from "@magical-athlete/game-data";
import type { ActionInput, LegalAction } from "../game/api";
import {
  actionsFor,
  actionOf,
  activeRacer,
  hostPlayer,
  phaseLabel,
  playerColor,
  playerName,
  racerAbilityName,
  racerDefinition,
  racerName,
  trackName
} from "../game/display";
import type { GameSession } from "../game/useGame";
import type { EffectAlert } from "../game/animation";
import {
  gameLogEntries,
  type GameLogTone
} from "../game/game-log";
import { useRaceAnimation, type RaceAnimation } from "../game/useRaceAnimation";
import { AbilityPrompt } from "./AbilityPrompt";
import { Board } from "./Board";

interface GameScreenProps {
  session: GameSession;
  busy: boolean;
  error: string | null;
  onAct: (action: ActionInput) => void;
  onRefresh: () => void;
  onLeave: () => void;
  onDismissError: () => void;
}

export function GameScreen({
  session,
  busy,
  error,
  onAct,
  onRefresh,
  onLeave,
  onDismissError
}: GameScreenProps) {
  const { view } = session;
  const pending = view.pendingActions[0];
  const animation = useRaceAnimation(view);
  const showBoard =
    view.currentRace !== null &&
    (view.phase === "RACING" ||
      view.phase === "RACE_COMPLETE" ||
      (view.phase === "RACE_PREPARATION" &&
        view.currentRace.racers.length > 0));

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-[#102a43] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
              {phaseLabel(view.phase)}
            </p>
            <h1 className="mt-1 text-2xl font-black sm:text-3xl">
              Magical Athlete Online
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-400">
              {view.gameId}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={busy}
              className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20 disabled:opacity-50"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
            >
              Leave
            </button>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto max-w-6xl px-5 py-3 sm:px-8">
            <ScoreStrip view={view} />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-5 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <aside className="order-first lg:order-none lg:sticky lg:top-5 lg:col-start-2">
          <RaceLog view={view} />
        </aside>

        <div className="order-last grid min-w-0 gap-5 lg:order-none lg:col-start-1 lg:row-start-1">
          {error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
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

          {pending ? (
            <AbilityPrompt view={view} pending={pending} onAct={onAct} />
          ) : null}

          {showBoard ? (
            <div className="relative">
              <Board
                view={view}
                overrides={animation.overrides}
                movingInstanceId={animation.movingInstanceId}
              />
              {animation.alert ? (
                <div className="pointer-events-none absolute inset-x-3 top-3 z-20">
                  <EffectAlertBanner view={view} animation={animation} />
                </div>
              ) : null}
            </div>
          ) : animation.alert ? (
            <EffectAlertBanner view={view} animation={animation} />
          ) : null}

          {showBoard && view.currentRace?.twist ? (
            <TwistPanel view={view} />
          ) : null}

          {pending ? (
            <p className="rounded-lg bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
              Waiting on {playerName(view, pending.playerId)} to resolve the
              ability. Other actions are locked until then.
            </p>
          ) : (
            <PhaseContent session={session} busy={busy} onAct={onAct} />
          )}

          <Standings view={view} />
        </div>
      </div>
    </main>
  );
}

const ALERT_STYLES: Record<
  EffectAlert["tone"],
  { card: string; icon: string }
> = {
  ability: {
    card: "border-violet-200 bg-violet-50 text-violet-900",
    icon: "✦"
  },
  arrow: {
    card: "border-sky-200 bg-sky-50 text-sky-900",
    icon: "→"
  },
  rock: {
    card: "border-red-200 bg-red-50 text-red-900",
    icon: "✕"
  },
  star: {
    card: "border-amber-200 bg-amber-50 text-amber-900",
    icon: "★"
  },
  trip: {
    card: "border-orange-200 bg-orange-50 text-orange-900",
    icon: "!"
  },
  finish: {
    card: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: "⚑"
  },
  warp: {
    card: "border-indigo-200 bg-indigo-50 text-indigo-900",
    icon: "↯"
  },
  eliminated: {
    card: "border-red-300 bg-red-100 text-red-950",
    icon: "✖"
  }
};

function EffectAlertBanner({
  view,
  animation
}: {
  view: GameView;
  animation: RaceAnimation;
}) {
  const alert = animation.alert;
  if (!alert) return null;
  const style = ALERT_STYLES[alert.tone] ?? ALERT_STYLES.ability;
  const racer = alert.racerInstanceId
    ? view.currentRace?.racers.find(
        (entry) => entry.instanceId === alert.racerInstanceId
      )
    : undefined;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-sm ${style.card}`}
    >
      <span className="text-lg leading-6" aria-hidden>
        {style.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{alert.title}</p>
        <p className="text-sm opacity-80">{alert.detail}</p>
      </div>
      {racer ? (
        <span
          className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
          style={{ backgroundColor: playerColor(view, racer.ownerId) }}
          aria-hidden
        />
      ) : null}
      {animation.animating ? (
        <span className="mt-1 shrink-0 text-[10px] font-bold uppercase tracking-wide opacity-60">
          playing
        </span>
      ) : null}
    </div>
  );
}

const LOG_TONE_STYLES: Record<GameLogTone, string> = {
  move: "bg-slate-400",
  ability: "bg-violet-500",
  trip: "bg-orange-500",
  finish: "bg-emerald-500",
  warp: "bg-indigo-500",
  eliminated: "bg-red-600"
};

/**
 * A persistent feed of what has happened in the race. It stays mounted in
 * every phase and scrolls independently so long races never push the board or
 * action panel off screen.
 */
function RaceLog({ view }: { view: GameView }) {
  const entries = useMemo(() => gameLogEntries(view), [view]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);
  const newestId = entries[entries.length - 1]?.id;

  useEffect(() => {
    const node = scrollRef.current;
    if (node && stickToBottomRef.current) {
      node.scrollTop = node.scrollHeight;
    }
  }, [newestId]);

  return (
    <section
      data-testid="race-log"
      className="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="font-bold">Race log</h2>
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
        </div>
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {entries.length} {entries.length === 1 ? "event" : "events"}
        </span>
      </div>
      <div
        ref={scrollRef}
        role="log"
        aria-label="Race log"
        onScroll={(event) => {
          const node = event.currentTarget;
          stickToBottomRef.current =
            node.scrollHeight - node.scrollTop - node.clientHeight < 24;
        }}
        className="max-h-48 overflow-y-auto overscroll-contain px-4 py-3 lg:max-h-[calc(100vh-11rem)]"
      >
        {entries.length === 0 ? (
          <p className="text-sm text-slate-500">
            {view.currentRace
              ? "No moves yet. Rolls, abilities and trips will appear here."
              : "The log fills in once a race begins."}
          </p>
        ) : (
          <ol className="space-y-2">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start gap-2 text-sm leading-5 text-slate-700"
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    LOG_TONE_STYLES[entry.tone]
                  }`}
                  aria-hidden
                />
                <span>{entry.text}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function ScoreStrip({ view }: { view: GameView }) {
  const pending = view.pendingActions[0];
  return (
    <div className="flex flex-wrap gap-2">
      {view.players.map((player) => {
        const active =
          view.currentTurnPlayerId === player.id ||
          pending?.playerId === player.id;
        return (
          <div
            key={player.id}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
              active
                ? "bg-white/15 ring-1 ring-white/30"
                : "bg-white/5"
            }`}
          >
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: playerColor(view, player.id) }}
            />
            <span className="font-semibold text-white">{player.name}</span>
            {player.type === "BOT" ? (
              <span className="rounded bg-cyan-300 px-1 text-[10px] font-bold uppercase text-cyan-950">
                bot
              </span>
            ) : null}
            {player.isHost ? (
              <span className="rounded bg-amber-300 px-1 text-[10px] font-bold uppercase text-amber-900">
                host
              </span>
            ) : null}
            <span className="font-mono text-cyan-200">{player.score} pts</span>
            {player.bronzeChips > 0 ? (
              <span className="text-amber-300">+{player.bronzeChips} bronze</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function PhaseContent({
  session,
  busy,
  onAct
}: {
  session: GameSession;
  busy: boolean;
  onAct: (action: ActionInput) => void;
}) {
  const { view } = session;
  switch (view.phase) {
    case "WAITING_FOR_PLAYERS":
    case "LOBBY_READY":
      return <LobbyPanel session={session} busy={busy} onAct={onAct} />;
    case "DRAFTING":
      return <DraftPanel session={session} busy={busy} onAct={onAct} />;
    case "RACE_PREPARATION":
      return <PreparationPanel session={session} busy={busy} onAct={onAct} />;
    case "RACING":
      return <RacingPanel session={session} busy={busy} onAct={onAct} />;
    case "RACE_COMPLETE":
      return <RaceCompletePanel session={session} busy={busy} onAct={onAct} />;
    case "NEXT_RACE":
      return <NextRacePanel session={session} busy={busy} onAct={onAct} />;
    case "FINAL_SCORING":
      return <FinalScoringPanel session={session} busy={busy} onAct={onAct} />;
    case "GAME_COMPLETE":
      return <GameCompletePanel view={view} />;
    default:
      return (
        <Panel title={phaseLabel(view.phase)}>
          <p className="text-sm text-slate-600">
            This phase is not playable in the current build.
          </p>
        </Panel>
      );
  }
}

function LobbyPanel({
  session,
  busy,
  onAct
}: {
  session: GameSession;
  busy: boolean;
  onAct: (action: ActionInput) => void;
}) {
  const { view, legalByPlayer } = session;
  const rows = view.players.flatMap((player) =>
    actionsFor(legalByPlayer, player.id)
      .filter(
        (action) =>
          action.type === "GAME:READY_UP" ||
          action.type === "GAME:START_DRAFT"
      )
      .map((action) => ({ player, action }))
  );

  return (
    <Panel
      title="Lobby"
      subtitle="Everyone must be ready before the draft can begin."
    >
      {rows.length === 0 ? (
        <p className="text-sm text-slate-600">Waiting for the host to continue.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {rows.map(({ player, action }) => (
            <ActionButton
              key={`${player.id}:${action.type}`}
              action={action}
              busy={busy}
              onClick={() =>
                onAct({
                  type: action.type,
                  playerId: player.id,
                  payload: {}
                })
              }
            />
          ))}
        </div>
      )}
    </Panel>
  );
}

function DraftPanel({
  session,
  busy,
  onAct
}: {
  session: GameSession;
  busy: boolean;
  onAct: (action: ActionInput) => void;
}) {
  const { view, legalByPlayer } = session;
  const draft = view.draft;
  if (!draft) {
    return <Panel title="Draft"><p className="text-sm text-slate-600">Draft data is unavailable.</p></Panel>;
  }

  const currentPickerId = draft.draftOrder[draft.currentPickIndex];
  const pickActions = currentPickerId
    ? actionsFor(legalByPlayer, currentPickerId).filter(
        (action) => action.type === "GAME:DRAFT_PICK"
      )
    : [];

  return (
    <Panel
      title={`Draft · Round ${draft.round} of ${draft.totalRounds}`}
      subtitle={`${
        currentPickerId ? playerName(view, currentPickerId) : "Nobody"
      } is picking. ${draft.revealedRacerIds.length} racer(s) available.`}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {draft.revealedRacerIds.map((racerId) => {
          const name = racerName(racerId);
          const summary = racerDefinition(racerId)?.summary;
          const action = pickActions.find(
            (candidate) => candidate.parameters.racerId === racerId
          );
          return (
            <button
              key={racerId}
              type="button"
              data-testid="draft-pick"
              disabled={!action || busy}
              onClick={() =>
                currentPickerId &&
                onAct({
                  type: "GAME:DRAFT_PICK",
                  playerId: currentPickerId,
                  payload: { racerId }
                })
              }
              className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition enabled:hover:border-cyan-400 enabled:hover:shadow disabled:cursor-not-allowed disabled:opacity-60"
            >
              <p className="font-bold">{name}</p>
              <p className="mt-1 text-xs font-semibold text-cyan-800">
                {racerAbilityName(racerId)}
              </p>
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-500">
                {summary ?? "No card summary recorded."}
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {view.players.map((player) => (
          <TeamCard key={player.id} view={view} player={player} />
        ))}
      </div>
    </Panel>
  );
}

function PreparationPanel({
  session,
  busy,
  onAct
}: {
  session: GameSession;
  busy: boolean;
  onAct: (action: ActionInput) => void;
}) {
  const { view, legalByPlayer } = session;
  const race = view.currentRace;
  if (!race) {
    return <Panel title="Race preparation"><p className="text-sm text-slate-600">No race prepared.</p></Panel>;
  }
  const required = view.settings.mode === "STANDARD" ? 1 : 2;

  return (
    <Panel
      title={`Race ${race.raceNumber} preparation · ${trackName(race.trackId)}`}
      subtitle={`Each player selects ${required} racer${
        required === 1 ? "" : "s"
      } for this race.`}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {view.players.map((player) => {
          const selected = race.racers.filter(
            (racer) => racer.ownerId === player.id
          );
          const counted = selected.filter(
            (racer) =>
              racer.temporaryData.timeImpExtra !== true &&
              racer.temporaryData.bonusRunner !== true &&
              racer.temporaryData.burgerTwin !== true
          );
          const options = actionsFor(legalByPlayer, player.id).filter(
            (action) => action.type === "GAME:SELECT_RACER"
          );
          return (
            <div
              key={player.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: playerColor(view, player.id) }}
                />
                <h3 className="font-bold">{player.name}</h3>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {counted.length} / {required} selected
                {selected.length > counted.length
                  ? ` · +${selected.length - counted.length} bonus runner`
                  : ""}
              </p>
              {selected.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1">
                  {selected.map((racer) => (
                    <span
                      key={racer.instanceId}
                      className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700"
                    >
                      {racerName(racer.racerId)}
                    </span>
                  ))}
                </div>
              ) : null}
              {options.length > 0 ? (
                <div className="mt-3 flex flex-col gap-2">
                  {options.map((action) => (
                    <button
                      key={`${action.parameters.racerId}`}
                      type="button"
                      data-testid="select-racer"
                      disabled={busy}
                      onClick={() =>
                        onAct({
                          type: "GAME:SELECT_RACER",
                          playerId: player.id,
                          payload: {
                            racerId: String(action.parameters.racerId)
                          }
                        })
                      }
                      className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-semibold transition hover:border-cyan-400 hover:bg-cyan-50 disabled:opacity-50"
                    >
                      {racerName(String(action.parameters.racerId))}
                      <span className="block text-xs font-normal text-slate-500">
                        {racerAbilityName(String(action.parameters.racerId))}
                      </span>
                    </button>
                  ))}
                </div>
              ) : counted.length >= required ? (
                <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  Ready to race
                </p>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  No unused racers available.
                </p>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-slate-500">
        The race starts automatically once every player has selected the required
        racers.
      </p>
    </Panel>
  );
}

function RacingPanel({
  session,
  busy,
  onAct
}: {
  session: GameSession;
  busy: boolean;
  onAct: (action: ActionInput) => void;
}) {
  const { view, legalByPlayer } = session;
  const race = view.currentRace;
  if (!race) return null;

  const currentPlayerId = view.currentTurnPlayerId;
  const actions = currentPlayerId
    ? actionsFor(legalByPlayer, currentPlayerId).filter((action) =>
        ["GAME:ROLL_DIE", "GAME:MOVE_RACER", "GAME:END_TURN"].includes(
          action.type
        )
      )
    : [];
  const racer = activeRacer(view);

  if (!currentPlayerId) {
    return (
      <Panel title="Racing">
        <p className="text-sm text-slate-600">Waiting for the next turn.</p>
      </Panel>
    );
  }

  return (
    <Panel
      title={`${playerName(view, currentPlayerId)}'s turn`}
      subtitle={turnStageText(view)}
    >
      <div className="flex flex-wrap items-center gap-3">
        {racer ? (
          <div className="rounded-lg bg-slate-100 px-3 py-2 text-sm">
            <span className="text-slate-500">Active racer:</span>{" "}
            <span className="font-semibold">
              {racerName(racer.racerId)}
            </span>{" "}
            <span className="text-slate-500">
              on space {racer.position}
              {racer.tripped ? " · tripped" : ""}
            </span>
          </div>
        ) : null}
        {(() => {
          const displayedRoll = race.mainMoveOverride ?? race.lastRoll;
          return typeof displayedRoll === "number" && displayedRoll > 0 ? (
            <div className="rounded-lg bg-cyan-50 px-3 py-2 text-sm font-semibold text-cyan-900">
              Roll: {displayedRoll}
            </div>
          ) : null;
        })()}
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <ActionButton
              key={`${action.type}:${String(
                action.parameters.racerInstanceId ??
                  action.parameters.racerId ??
                  ""
              )}`}
              action={action}
              busy={busy}
              onClick={() =>
                onAct({
                  type: action.type,
                  playerId: currentPlayerId,
                  payload: { ...action.parameters }
                })
              }
            />
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {race.racers.map((entry) => (
          <div
            key={entry.instanceId}
            className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <span className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: playerColor(view, entry.ownerId) }}
              />
              <span className="font-semibold">{racerName(entry.racerId)}</span>
              <span className="text-xs text-slate-400">
                {playerName(view, entry.ownerId)}
              </span>
            </span>
            <span className="font-mono text-xs text-slate-600">
              {entry.finished
                ? `finished #${entry.finishPosition ?? "?"}`
                : `space ${entry.position}`}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function RaceCompletePanel({
  session,
  busy,
  onAct
}: {
  session: GameSession;
  busy: boolean;
  onAct: (action: ActionInput) => void;
}) {
  const { view, legalByPlayer } = session;
  const host = hostPlayer(view);
  const scoreAction = host
    ? actionOf(actionsFor(legalByPlayer, host.id), "GAME:COMPLETE_RACE")
    : undefined;
  const placements = view.currentRace?.placements ?? [];

  return (
    <Panel
      title={`Race ${view.currentRace?.raceNumber ?? ""} complete`}
      subtitle="Award race points, then continue the tournament."
    >
      <ol className="space-y-1 text-sm">
        {placements.map((placement) => (
          <li
            key={placement.racerInstanceId}
            className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
          >
            <span>
              <span className="mr-2 font-mono text-slate-400">
                #{placement.position}
              </span>
              {racerName(
                view.currentRace?.racers.find(
                  (racer) => racer.instanceId === placement.racerInstanceId
                )?.racerId ?? placement.racerInstanceId
              )}
              <span className="ml-2 text-xs text-slate-500">
                {playerName(view, placement.playerId)}
              </span>
            </span>
            <span className="font-semibold text-cyan-800">
              +{placement.pointsAwarded}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-4">
        {scoreAction ? (
          <ActionButton
            action={scoreAction}
            busy={busy}
            onClick={() =>
              onAct({
                type: scoreAction.type,
                playerId: host!.id,
                payload: {}
              })
            }
          />
        ) : (
          <p className="text-sm text-slate-500">
            Waiting for the host to score the race.
          </p>
        )}
      </div>
    </Panel>
  );
}

function NextRacePanel({
  session,
  busy,
  onAct
}: {
  session: GameSession;
  busy: boolean;
  onAct: (action: ActionInput) => void;
}) {
  const { view, legalByPlayer } = session;
  const host = hostPlayer(view);
  const action = host
    ? actionOf(actionsFor(legalByPlayer, host.id), "GAME:NEXT_RACE")
    : undefined;
  const nextTrack =
    view.settings.trackSequence[view.tournament.currentRaceNumber] ?? null;

  return (
    <Panel
      title="Race scored"
      subtitle={
        nextTrack
          ? `Next race: ${trackName(nextTrack)}.`
          : "The tournament is ready for final scoring."
      }
    >
      {action ? (
        <ActionButton
          action={action}
          busy={busy}
          onClick={() =>
            onAct({ type: action.type, playerId: host!.id, payload: {} })
          }
        />
      ) : (
        <p className="text-sm text-slate-500">
          Waiting for the host to start the next race.
        </p>
      )}
    </Panel>
  );
}

function FinalScoringPanel({
  session,
  busy,
  onAct
}: {
  session: GameSession;
  busy: boolean;
  onAct: (action: ActionInput) => void;
}) {
  const { view, legalByPlayer } = session;
  const host = hostPlayer(view);
  const action = host
    ? actionOf(actionsFor(legalByPlayer, host.id), "GAME:FINALIZE")
    : undefined;

  return (
    <Panel
      title="Final scoring"
      subtitle="All races are scored. Finalize the tournament to crown the winner."
    >
      {action ? (
        <ActionButton
          action={action}
          busy={busy}
          onClick={() =>
            onAct({ type: action.type, playerId: host!.id, payload: {} })
          }
        />
      ) : (
        <p className="text-sm text-slate-500">
          Waiting for the host to finalize the tournament.
        </p>
      )}
    </Panel>
  );
}

function GameCompletePanel({ view }: { view: GameView }) {
  const winners = (view.tournament.winnerIds ?? []).map((id) =>
    playerName(view, id)
  );
  return (
    <Panel
      title="Tournament complete"
      subtitle={winners.length > 0 ? `Winner: ${winners.join(" & ")}` : "No winner recorded."}
    >
      <p className="text-sm text-slate-600">
        Use “Leave” to start another tournament.
      </p>
    </Panel>
  );
}

function TwistPanel({ view }: { view: GameView }) {
  const race = view.currentRace;
  const twist = race?.twist;
  if (!race || !twist) return null;

  const chips =
    race.boardCounters?.filter((counter) => counter.kind === "pinata_chip")
      .length ?? 0;
  const notes: string[] = [];
  if (typeof twist.devourerPosition === "number") {
    notes.push(`Devourer on space ${twist.devourerPosition}`);
  }
  if (twist.reversed === true) notes.push("Race reversed");
  if (twist.chaosWand === true) {
    notes.push(
      `Chaos Wand: ${twist.skippedTurns ?? 0} turn(s) still skipped`
    );
  }
  if ((twist.mainMoveBonus ?? 0) !== 0) {
    notes.push(`Main Move ${twist.mainMoveBonus! > 0 ? "+" : ""}${twist.mainMoveBonus}`);
  }
  if (twist.scryingPool === true) notes.push("Main Move 6+ eliminates");
  if (twist.pinata === true) notes.push(`${chips} point chip(s) left`);
  if (twist.fixedRolls) {
    const rolls = Object.entries(twist.fixedRolls)
      .map(
        ([playerId, roll]) =>
          `${playerName(view, playerId)}: ${roll}`
      )
      .join(", ");
    if (rolls) notes.push(`Fixed rolls — ${rolls}`);
  }
  if ((twist.nextRaceJoiners?.length ?? 0) > 0) {
    notes.push(
      `${twist.nextRaceJoiners!.length} runner(s) join next race`
    );
  }

  return (
    <section className="rounded-xl border border-violet-200 bg-violet-50 p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-violet-950">Twist in play</h2>
        <span className="text-xs font-semibold uppercase tracking-wide text-violet-700">
          {twist.deck.length} card(s) left in deck
        </span>
      </div>
      {notes.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-violet-900">
          {notes.map((note) => (
            <li
              key={note}
              className="rounded-full bg-white/70 px-2 py-1 ring-1 ring-violet-200"
            >
              {note}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {twist.activeCards.map((cardId, index) => {
          const card = TWIST_CARDS[cardId as keyof typeof TWIST_CARDS];
          return (
            <div
              key={`${cardId}:${index}`}
              className="rounded-lg border border-violet-200 bg-white px-3 py-2"
            >
              <p className="text-sm font-bold text-violet-950">
                {card?.name ?? cardId}
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                {card?.text ?? "Card text unavailable."}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Standings({ view }: { view: GameView }) {
  const ranked = [...view.players].sort((a, b) => b.score - a.score);
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-4 py-3">
        <h2 className="font-bold">Standings</h2>
      </div>
      <div className="divide-y divide-slate-100">
        {ranked.map((player, index) => (
          <div
            key={player.id}
            className="flex items-center justify-between px-4 py-3 text-sm"
          >
            <span className="flex items-center gap-2">
              <span className="w-5 font-mono text-slate-400">{index + 1}.</span>
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: playerColor(view, player.id) }}
              />
              <span className="font-semibold">{player.name}</span>
              {player.type === "BOT" ? (
                <span className="rounded bg-cyan-100 px-1 text-[10px] font-bold uppercase text-cyan-800">
                  bot
                </span>
              ) : null}
              <span className="text-xs text-slate-400">
                {player.racers.length} drafted
              </span>
            </span>
            <span className="font-mono font-semibold">{player.score} pts</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function TeamCard({ view, player }: { view: GameView; player: PlayerState }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: playerColor(view, player.id) }}
        />
        <p className="text-sm font-bold">{player.name}</p>
        {player.type === "BOT" ? (
          <span className="rounded bg-cyan-100 px-1 text-[10px] font-bold uppercase text-cyan-800">
            bot
          </span>
        ) : null}
      </div>
      {player.racers.length === 0 ? (
        <p className="mt-2 text-xs text-slate-400">No racers yet.</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1">
          {player.racers.map((racerId) => (
            <span
              key={racerId}
              className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700"
            >
              {racerName(racerId)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Panel({
  title,
  subtitle,
  children
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold">{title}</h2>
      {subtitle ? (
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ActionButton({
  action,
  busy,
  onClick
}: {
  action: LegalAction;
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      title={action.description}
      className="rounded-lg bg-[#102a43] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1f4a72] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {action.label}
    </button>
  );
}

function turnStageText(view: GameView): string {
  const race = view.currentRace;
  if (!race) return "";
  switch (race.turnStage) {
    case "AWAITING_ROLL":
      return "Roll the die to start this turn.";
    case "AWAITING_MOVE":
      return `Move the active racer ${
        race.mainMoveOverride ?? race.lastRoll ?? ""
      } space(s).`;
    case "TURN_COMPLETE":
      return "The move is resolved. End the turn when ready.";
    default:
      return "Resolve the turn.";
  }
}