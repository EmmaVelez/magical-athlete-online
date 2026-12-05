import type { GameView, PendingAction } from "@magical-athlete/shared";
import type { ActionInput } from "../game/api";
import {
  abilityName,
  optionLabel,
  playerColor,
  playerName
} from "../game/display";

export function AbilityPrompt({
  view,
  pending,
  onAct
}: {
  view: GameView;
  pending: PendingAction;
  onAct: (action: ActionInput) => void;
}) {
  const triggerId = String(pending.parameters.triggerId ?? "");
  const choices = Array.isArray(pending.parameters.options)
    ? pending.parameters.options.map(String)
    : [];
  const isChoice = pending.parameters.kind === "ABILITY_CHOICE";
  const roll =
    typeof pending.parameters.roll === "number"
      ? pending.parameters.roll
      : undefined;
  const color = playerColor(view, pending.playerId);

  const answer = (payload: Record<string, unknown>) =>
    onAct({
      type: "GAME:ABILITY_DECISION",
      playerId: pending.playerId,
      payload: { triggerId, ...payload }
    });

  return (
    <section
      data-testid="ability-prompt"
      className="rounded-xl border-2 p-5 shadow-sm"
      style={{ borderColor: color, backgroundColor: `${color}0d` }}
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Ability decision · {playerName(view, pending.playerId)}
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            {abilityName(pending.abilityId)}
          </h2>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm">
          {isChoice
            ? pending.parameters.valueType === "number"
              ? "Choose a number"
              : "Choose an option"
            : pending.optional
              ? "Activate?"
              : "Resolve"}
        </span>
      </div>

      <p className="mt-2 text-sm leading-6 text-slate-700">{pending.prompt}</p>

      {roll !== undefined ? (
        <p
          data-testid="ability-roll"
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-cyan-50 px-3 py-1.5 text-sm font-semibold text-cyan-900"
        >
          <span className="text-cyan-700">You rolled</span>
          <span className="text-lg leading-none">{roll}</span>
        </p>
      ) : null}

      {isChoice ? (
        choices.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {choices.map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => answer({ choice })}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 hover:ring-slate-300"
              >
                {optionLabel(view, pending, choice)}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => answer({ activate: false })}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
            >
              No legal options — continue
            </button>
          </div>
        )
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => answer({ activate: true })}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
            style={{ backgroundColor: color }}
          >
            {pending.optional ? "Use ability" : "Resolve ability"}
          </button>
          {pending.optional ? (
            <button
              type="button"
              onClick={() => answer({ activate: false })}
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50"
            >
              Decline
            </button>
          ) : null}
        </div>
      )}
    </section>
  );
}