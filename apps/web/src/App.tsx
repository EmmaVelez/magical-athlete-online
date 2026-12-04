import { useState } from "react";
import { gameApi, type CreateGameInput } from "./game/api";
import { useGame } from "./game/useGame";
import { GameScreen } from "./components/GameScreen";
import { HomeScreen } from "./components/HomeScreen";

export default function App() {
  const game = useGame();
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const createGame = async (input: CreateGameInput) => {
    setCreating(true);
    setCreateError(null);
    try {
      const created = await gameApi.createGame(input);
      const firstPlayer = created.players[0];
      const host = created.players.find((player) => player.isHost) ?? firstPlayer;
      if (!firstPlayer || !host) {
        throw new Error("The created game has no players.");
      }

      let version = created.version;
      for (const player of created.players) {
        // Bots are created ready; only humans need to ready up.
        if (player.type === "BOT") continue;
        const ready = await gameApi.applyAction(created.gameId, {
          type: "GAME:READY_UP",
          playerId: player.id,
          payload: {},
          expectedVersion: version
        });
        version = ready.version;
      }
      await gameApi.applyAction(created.gameId, {
        type: "GAME:START_DRAFT",
        playerId: host.id,
        payload: { seed: input.seed },
        expectedVersion: version
      });

      await game.start(created.gameId);
    } catch (caught) {
      setCreateError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setCreating(false);
    }
  };

  if (game.session) {
    return (
      <GameScreen
        session={game.session}
        busy={game.busy}
        error={game.error}
        onAct={game.act}
        onRefresh={() => void game.refresh()}
        onLeave={game.leave}
        onDismissError={() => game.setError(null)}
      />
    );
  }

  return (
    <HomeScreen
      creating={creating}
      error={createError}
      onCreate={(input) => void createGame(input)}
      onDismissError={() => setCreateError(null)}
    />
  );
}