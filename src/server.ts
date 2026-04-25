import express from "express";
import { bot, registerSlashCommands } from "./bot.js";
import { discordWebhookHandler } from "./routes/webhook.js";
import { startGatewayListener } from "./gateway.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use("/api/webhooks", express.raw({ type: "*/*" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/webhooks/discord", discordWebhookHandler);

async function start() {
  await bot.initialize();
  await registerSlashCommands();

  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
    startGatewayListener();
  });
}

process.on("SIGTERM", async () => {
  await bot.shutdown();
  process.exit(0);
});

start();
