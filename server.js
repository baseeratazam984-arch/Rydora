import { createServer } from "node:http";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const dev = !process.argv.includes("--production") && process.env.NODE_ENV !== "production";
if (!dev) process.env.NODE_ENV = "production";

const hostname = process.env.HOST || "0.0.0.0";
const port = Number.parseInt(process.env.PORT || "3000", 10);

const { default: next } = await import("next");
const { Server } = await import("socket.io");
const { connectDB } = await import("./src/lib/db.js");
const { bootstrap } = await import("./src/lib/bootstrap.js");
const { registerSocketHandlers } = await import("./src/lib/socket-server.js");

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();
await connectDB();
await bootstrap();

const httpServer = createServer((req, res) => handle(req, res));
const io = new Server(httpServer, {
  path: "/socket.io",
  serveClient: false,
  cors: { origin: true, credentials: true },
});

// API route handlers emit through this shared instance.
globalThis.__rydoraIO = io;
registerSocketHandlers(io);

httpServer.listen(port, () => {
  console.log(`\n  ▲ RYDORA ${dev ? "development" : "production"} server`);
  console.log(`  → http://localhost:${port}`);
  console.log(`  → realtime: socket.io ready on /socket.io\n`);
});

const shutdown = async (signal) => {
  console.log(`\n${signal} received — shutting down RYDORA…`);
  io.close();
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
