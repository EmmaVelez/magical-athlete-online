import { TRACKS } from "@magical-athlete/game-data";
import type { GameView, RacerState } from "@magical-athlete/shared";
import { playerColor, racerName, titleCase } from "../game/display";

const SPECIAL_FILL: Record<string, string> = {
  START: "#059669",
  FINISH: "#d97706",
  STAR: "#facc15",
  ROCK: "#ef4444",
  ARROW: "#38bdf8",
  WHIRL: "#a855f7"
};

const SPECIAL_TEXT: Record<string, string> = {
  START: "S",
  FINISH: "F",
  STAR: "★",
  ROCK: "✕",
  ARROW: "→",
  WHIRL: "◎"
};

export function Board({
  view,
  overrides,
  movingInstanceId
}: {
  view: GameView;
  overrides?: Record<string, RacerState>;
  movingInstanceId?: string | null;
}) {
  const race = view.currentRace;
  if (!race) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
        No race has been prepared yet.
      </div>
    );
  }

  const track = TRACKS[race.trackId];
  const coordinates = track.layout.spaceCoordinates;

  const byCoordinate = new Map<string, RacerState[]>();
  for (const racer of race.racers) {
    const display = overrides?.[racer.instanceId] ?? racer;
    const coordinate =
      coordinates[display.position] ?? coordinates[0]!;
    const key = `${coordinate.x}:${coordinate.y}`;
    const group = byCoordinate.get(key) ?? [];
    group.push(display);
    byCoordinate.set(key, group);
  }

  const path = coordinates
    .map((coordinate, index) =>
      `${index === 0 ? "M" : "L"} ${coordinate.x} ${coordinate.y}`
    )
    .join(" ");

  const twistBoundary = track.twistBoundary;
  const twistFrom =
    twistBoundary === undefined ? undefined : coordinates[twistBoundary];
  const twistTo =
    twistBoundary === undefined ? undefined : coordinates[twistBoundary + 1];
  const twistMarker =
    twistFrom && twistTo
      ? {
          x: (twistFrom.x + twistTo.x) / 2,
          y: (twistFrom.y + twistTo.y) / 2
        }
      : null;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Race {race.raceNumber} · {track.name}
          </p>
          <p className="text-sm text-slate-600">
            {race.twist?.reversed === true
              ? "Reversed: race toward Start, reach space 0 to win"
              : race.racers.filter((racer) => racer.finished).length > 0
                ? `${race.racers.filter((racer) => racer.finished).length} racer(s) finished`
                : "Start to finish, 30 spaces"}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
          <LegendSwatch color={SPECIAL_FILL.STAR!} label="Star" />
          <LegendSwatch color={SPECIAL_FILL.ROCK!} label="Rock" />
          <LegendSwatch color={SPECIAL_FILL.ARROW!} label="Arrow" />
          <LegendSwatch color={SPECIAL_FILL.WHIRL!} label="Whirl" />
          <LegendSwatch color={SPECIAL_FILL.FINISH!} label="Finish" />
          {track.twistBoundary !== undefined ? (
            <LegendSwatch color="#a855f7" label="Twist" />
          ) : null}
          {race.twist?.pinata === true ? (
            <LegendSwatch color="#fbbf24" label="Point chip" />
          ) : null}
          {race.boardCounters?.some((counter) => counter.kind === "curse") ? (
            <LegendSwatch color="#6b21a8" label="Curse" />
          ) : null}
          {typeof race.twist?.devourerPosition === "number" ? (
            <LegendSwatch color="#4c1d95" label="Devourer" />
          ) : null}
        </div>
      </div>

      <svg
        viewBox={track.layout.viewBox}
        role="img"
        aria-label={`${track.name} race board`}
        className="block w-full bg-slate-50"
      >
        <path
          d={path}
          fill="none"
          stroke="#cbd5e1"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={path}
          fill="none"
          stroke="#f8fafc"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1={coordinates.at(-1)!.x}
          y1={coordinates.at(-1)!.y}
          x2={coordinates[0]!.x}
          y2={coordinates[0]!.y}
          stroke="#cbd5e1"
          strokeWidth={5}
          strokeLinecap="round"
        />
        <line
          x1={coordinates.at(-1)!.x}
          y1={coordinates.at(-1)!.y}
          x2={coordinates[0]!.x}
          y2={coordinates[0]!.y}
          stroke="#f8fafc"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="2 2"
        />

        {track.spaces.map((space) => {
          const coordinate = coordinates[space.index]!;
          const fill = SPECIAL_FILL[space.type] ?? "#e2e8f0";
          const text = SPECIAL_TEXT[space.type] ?? String(space.index);
          const lightText =
            space.type === "START" ||
            space.type === "FINISH" ||
            space.type === "ROCK";
          return (
            <g key={space.index}>
              <circle
                cx={coordinate.x}
                cy={coordinate.y}
                r={2.5}
                fill={fill}
                stroke="#64748b"
                strokeWidth={0.4}
              >
                <title>
                  {`Space ${space.index} · ${titleCase(space.type)}${
                    space.label ? ` · ${space.label}` : ""
                  }`}
                </title>
              </circle>
              {space.type === "ARROW" ? (
                <text
                  x={coordinate.x}
                  y={coordinate.y + 0.9}
                  textAnchor="middle"
                  fontSize={2.4}
                  fontWeight={700}
                  fill="#0c4a6e"
                >
                  {(space.arrowDelta ?? 0) > 0 ? "→" : "←"}
                </text>
              ) : space.type === "STAR" ? (
                <text
                  x={coordinate.x}
                  y={coordinate.y + 1}
                  textAnchor="middle"
                  fontSize={3}
                  fill="#78350f"
                >
                  ★
                </text>
              ) : space.type === "WHIRL" ? (
                <text
                  x={coordinate.x}
                  y={coordinate.y + 1}
                  textAnchor="middle"
                  fontSize={2.8}
                  fontWeight={700}
                  fill="#ffffff"
                >
                  ◎
                </text>
              ) : (
                <text
                  x={coordinate.x}
                  y={coordinate.y + 0.8}
                  textAnchor="middle"
                  fontSize={space.type === "NORMAL" ? 1.7 : 1.5}
                  fontWeight={700}
                  fill={lightText ? "#ffffff" : "#334155"}
                >
                  {text}
                </text>
              )}
            </g>
          );
        })}

        {twistMarker ? (
          <g>
            <circle
              cx={twistMarker.x}
              cy={twistMarker.y}
              r={3.2}
              fill="#7c3aed"
              stroke="#ffffff"
              strokeWidth={0.4}
            >
              <title>
                {`Twist: the first racer to pass space ${twistBoundary} draws a twist card`}
              </title>
            </circle>
            <text
              x={twistMarker.x}
              y={twistMarker.y + 0.9}
              textAnchor="middle"
              fontSize={2.4}
              fontWeight={800}
              fill="#ffffff"
            >
              T
            </text>
          </g>
        ) : null}

        {(race.boardCounters ?? [])
          .filter(
            (counter) =>
              counter.kind === "pinata_chip" || counter.kind === "curse"
          )
          .map((counter) => {
            const coordinate = coordinates[counter.position];
            if (!coordinate) return null;
            const curse = counter.kind === "curse";
            return (
              <g key={counter.id} pointerEvents="none">
                <circle
                  cx={coordinate.x + (curse ? -2 : 2)}
                  cy={coordinate.y - 2}
                  r={1.1}
                  fill={curse ? "#6b21a8" : "#fbbf24"}
                  stroke={curse ? "#f5d0fe" : "#92400e"}
                  strokeWidth={0.3}
                >
                  <title>
                    {curse
                      ? `Curse on space ${counter.position}`
                      : `Pinata point chip on space ${counter.position}`}
                  </title>
                </circle>
              </g>
            );
          })}

        {typeof race.twist?.devourerPosition === "number" ? (
          (() => {
            const coordinate = coordinates[race.twist.devourerPosition];
            if (!coordinate) return null;
            return (
              <g pointerEvents="none">
                <circle
                  cx={coordinate.x}
                  cy={coordinate.y - 4}
                  r={2.6}
                  fill="#4c1d95"
                  stroke="#facc15"
                  strokeWidth={0.5}
                >
                  <title>{`The Devourer on space ${race.twist.devourerPosition}`}</title>
                </circle>
                <text
                  x={coordinate.x}
                  y={coordinate.y - 3.1}
                  textAnchor="middle"
                  fontSize={2.4}
                  fontWeight={900}
                  fill="#facc15"
                >
                  D
                </text>
              </g>
            );
          })()
        ) : null}

        {[...byCoordinate.entries()].flatMap(([key, group]) => {
          const [xText, yText] = key.split(":");
          const x = Number(xText);
          const y = Number(yText);
          const count = group.length;
          return group.map((racer, index) => {
            const angle = (Math.PI * 2 * index) / Math.max(count, 1) - Math.PI / 2;
            const spread = count > 1 ? 2.7 : 0;
            const cx = x + Math.cos(angle) * spread;
            const cy = y + Math.sin(angle) * spread;
            const active = race.activeRacerInstanceId === racer.instanceId;
            const moving = movingInstanceId === racer.instanceId;
            const color = playerColor(view, racer.ownerId);
            return (
              <g
                key={racer.instanceId}
                opacity={racer.eliminated ? 0.35 : 1}
                data-testid="board-racer"
              >
                {moving ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={4.1}
                    fill={color}
                    opacity={0.25}
                    className="board-racer-moving"
                  />
                ) : null}
                {active ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={3.4}
                    fill="none"
                    stroke={color}
                    strokeWidth={0.8}
                    strokeDasharray="1 1"
                  />
                ) : null}
                <circle
                  cx={cx}
                  cy={cy}
                  r={2.2}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth={0.5}
                >
                  <title>
                    {`${racerName(racer.racerId)} · space ${racer.position}${
                      racer.tripped ? " · tripped" : ""
                    }${racer.finished ? " · finished" : ""}`}
                  </title>
                </circle>
                <text
                  x={cx}
                  y={cy + 0.8}
                  textAnchor="middle"
                  fontSize={2.1}
                  fontWeight={800}
                  fill="#ffffff"
                >
                  {racerName(racer.racerId).charAt(0)}
                </text>
                {racer.tripped ? (
                  <text
                    x={cx + 1.8}
                    y={cy - 1.4}
                    textAnchor="middle"
                    fontSize={2.4}
                    fontWeight={900}
                    fill="#b91c1c"
                  >
                    !
                  </text>
                ) : null}
              </g>
            );
          });
        })}
      </svg>
    </div>
  );
}

function LegendSwatch({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}