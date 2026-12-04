import {
  EasyBot,
  NormalBot,
  runSimulation,
  type BotPlayer,
  type SimulationResult
} from "@magical-athlete/bot-engine";
import {
  PLAYER_COUNT_BY_MODE,
  STANDARD_TRACK_SEQUENCE
} from "@magical-athlete/game-data";
import { SeededRandomSource } from "@magical-athlete/game-engine";
import type { GameMode } from "@magical-athlete/shared";
import { GameService } from "../services/game-service";

type BotKind = "easy" | "normal";
type ModeArg = "standard" | "two-player" | "three-player-double" | "all";

interface ModePlan {
  mode: GameMode;
  label: string;
  players: number;
}

const MODE_LABELS: Record<GameMode, string> = {
  STANDARD: "standard",
  TWO_PLAYER: "two-player",
  THREE_PLAYER_DOUBLE: "three-player-double"
};

const args = parseArgs(process.argv.slice(2));

if (args.help) {
  console.log(`Magical Athlete bot simulation runner

Usage:
  npm run sim -- [options]

Options:
  --games <count>   Games per mode (default: 50)
  --seed <seed>     Base seed; each game derives its own seed (default: simulation)
  --mode <mode>     standard | two-player | three-player-double | all (default: all)
  --players <n>     Player count for standard mode (3-6)
  --bot <kind>      easy | normal (default: normal)
  --verbose         Print one line per game
  --help            Show this help

Every game runs through the real GameService and the same legal-action
interface as human players, including ability decisions.`);
  process.exit(0);
}

const gamesPerMode = positiveInteger(args.games, 50, "--games");
const baseSeed = args.seed ?? "simulation";
const botKind: BotKind = args.bot === "easy" ? "easy" : "normal";
const plans = modePlans(args.mode ?? "all", args.players);

const startedAt = Date.now();
const results: SimulationResult[] = [];

for (const plan of plans) {
  for (let index = 0; index < gamesPerMode; index++) {
    const seed = `${baseSeed}:${plan.label}:${index}`;
    const result = await simulateOne(plan, seed, botKind);
    results.push(result);
    if (args.verbose) {
      const status = result.completed ? "ok" : `FAILED (${result.phase})`;
      console.log(`${plan.label} #${index} ${status} steps=${result.steps}`);
    }
  }
}

const durationMs = Date.now() - startedAt;
const failed = results.filter((result) => !result.completed);
const summary = {
  bot: botKind.toUpperCase(),
  modes: plans.map((plan) => ({
    mode: plan.label,
    players: plan.players,
    games: results.filter(
      (result) => result.mode === plan.mode && result.seed.includes(`:${plan.label}:`)
    ).length
  })),
  games: results.length,
  completed: results.length - failed.length,
  failed: failed.length,
  durationMs,
  averageSteps: round(mean(results.map((result) => result.steps))),
  averageAbilityDecisions: round(
    mean(results.map((result) => result.abilityDecisions))
  ),
  byMode: summarizeByMode(results),
  failures: failed.slice(0, 10)
};

console.log(JSON.stringify(summary, null, 2));

if (failed.length > 0) {
  process.exitCode = 1;
}

async function simulateOne(
  plan: ModePlan,
  seed: string,
  kind: BotKind
): Promise<SimulationResult> {
  const players = Array.from({ length: plan.players }, (_, index) => {
    const id = `player-${index + 1}`;
    return { id, name: `Player ${index + 1}` };
  });

  const bots: Record<string, BotPlayer> = {};
  for (const player of players) {
    const random = new SeededRandomSource(`${seed}:bot:${player.id}`);
    bots[player.id] =
      kind === "easy" ? new EasyBot(player.id, random) : new NormalBot(player.id, random);
  }

  return runSimulation({
    service: new GameService(),
    game: {
      id: `sim-${plan.label}-${seed.replace(/[^a-z0-9]+/gi, "-")}`,
      players,
      mode: plan.mode,
      trackSequence: STANDARD_TRACK_SEQUENCE,
      scoringTable: [5, 3, 2, 1],
      seed
    },
    bots
  });
}

function modePlans(mode: ModeArg, playersOverride?: number): ModePlan[] {
  const build = (gameMode: GameMode, players: number): ModePlan => ({
    mode: gameMode,
    label: MODE_LABELS[gameMode],
    players
  });

  switch (mode) {
    case "standard": {
      const players = clampPlayers(
        playersOverride ??
          PLAYER_COUNT_BY_MODE.STANDARD.min,
        PLAYER_COUNT_BY_MODE.STANDARD
      );
      return [build("STANDARD", players)];
    }
    case "two-player":
      return [build("TWO_PLAYER", PLAYER_COUNT_BY_MODE.TWO_PLAYER.min)];
    case "three-player-double":
      return [
        build(
          "THREE_PLAYER_DOUBLE",
          PLAYER_COUNT_BY_MODE.THREE_PLAYER_DOUBLE.min
        )
      ];
    case "all":
    default:
      return [
        build(
          "STANDARD",
          clampPlayers(
            playersOverride ?? PLAYER_COUNT_BY_MODE.STANDARD.min,
            PLAYER_COUNT_BY_MODE.STANDARD
          )
        ),
        build("TWO_PLAYER", PLAYER_COUNT_BY_MODE.TWO_PLAYER.min),
        build(
          "THREE_PLAYER_DOUBLE",
          PLAYER_COUNT_BY_MODE.THREE_PLAYER_DOUBLE.min
        )
      ];
  }
}

function summarizeByMode(results: SimulationResult[]) {
  const groups = new Map<string, SimulationResult[]>();
  for (const result of results) {
    const label = MODE_LABELS[result.mode];
    groups.set(label, [...(groups.get(label) ?? []), result]);
  }

  return Object.fromEntries(
    [...groups.entries()].map(([mode, group]) => [
      mode,
      {
        games: group.length,
        completed: group.filter((result) => result.completed).length,
        averageSteps: round(mean(group.map((result) => result.steps))),
        averageAbilityDecisions: round(
          mean(group.map((result) => result.abilityDecisions))
        ),
        races: round(mean(group.map((result) => result.raceResults)))
      }
    ])
  );
}

function clampPlayers(
  value: number,
  limits: { min: number; max: number }
): number {
  if (!Number.isInteger(value) || value < limits.min || value > limits.max) {
    throw new Error(
      `Player count must be an integer between ${limits.min} and ${limits.max}.`
    );
  }
  return value;
}

function positiveInteger(
  raw: string | undefined,
  fallback: number,
  label: string
): number {
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive integer.`);
  }
  return value;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

interface ParsedArgs {
  help: boolean;
  games?: string;
  seed?: string;
  mode?: ModeArg;
  players?: number;
  bot?: BotKind;
  verbose: boolean;
}

function parseArgs(argv: string[]): ParsedArgs {
  const parsed: ParsedArgs = { help: false, verbose: false };

  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    switch (arg) {
      case "--help":
      case "-h":
        parsed.help = true;
        break;
      case "--verbose":
        parsed.verbose = true;
        break;
      case "--games": {
        const value = argv[++index];
        if (value !== undefined) parsed.games = value;
        break;
      }
      case "--seed": {
        const value = argv[++index];
        if (value !== undefined) parsed.seed = value;
        break;
      }
      case "--mode": {
        const value = argv[++index];
        if (value !== undefined) parsed.mode = value as ModeArg;
        break;
      }
      case "--players":
        parsed.players = positiveInteger(argv[++index], 0, "--players");
        break;
      case "--bot": {
        const value = argv[++index];
        if (value !== undefined) parsed.bot = value as BotKind;
        break;
      }
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return parsed;
}