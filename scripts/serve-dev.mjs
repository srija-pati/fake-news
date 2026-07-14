import { createServer } from "vite";
import fs from "node:fs";

const log = fs.createWriteStream("dev-server.log", { flags: "a" });
const write = (message) => log.write(`[${new Date().toISOString()}] ${message}\n`);

process.on("uncaughtException", (error) => {
  write(`uncaughtException: ${error?.stack || error}`);
});

process.on("unhandledRejection", (error) => {
  write(`unhandledRejection: ${error?.stack || error}`);
});

write("starting vite dev server");

const server = await createServer({
  configFile: "vite.config.ts",
  server: {
    host: "0.0.0.0",
    port: 5173,
  },
});

await server.listen();
server.printUrls();
write("vite dev server listening on 0.0.0.0:5173");

process.on("SIGINT", async () => {
  write("received SIGINT");
  await server.close();
  process.exit(0);
});

setInterval(() => {}, 60_000);
