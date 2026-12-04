import { Server } from "socket.io";
import { buildApp } from "./app";
import { loadConfig } from "./config";
import { registerSocketHandlers } from "./sockets";

const config = loadConfig();
const app = await buildApp(config);
const io = new Server(app.server, {
  cors: {
    origin: config.WEB_ORIGIN,
    credentials: true
  }
});

registerSocketHandlers(io);

const shutdown = async (signal: string) => {
  app.log.info({ signal }, "Shutting down");
  io.close();
  await app.close();
  process.exit(0);
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
