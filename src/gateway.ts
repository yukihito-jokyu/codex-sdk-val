import { bot } from "./bot.js";
import type { DiscordAdapter } from "@chat-adapter/discord";

const GATEWAY_DURATION_MS = 30 * 60 * 1000;
const RESTART_DELAY_MS = 5_000;

let currentAbortController: AbortController | null = null;

export function startGatewayListener(): void {
  const discord = bot.getAdapter("discord") as DiscordAdapter | undefined;
  if (!discord) {
    console.error("Discord adapter not found");
    return;
  }

  runListener(discord);
}

async function runListener(discord: DiscordAdapter): Promise<void> {
  currentAbortController?.abort();
  currentAbortController = new AbortController();

  try {
    // legacy mode: webhookUrlなし → Gatewayイベントを直接処理
    await discord.startGatewayListener(
      {
        waitUntil: (task: Promise<unknown>) => {
          task.catch((err: unknown) =>
            console.error("Gateway listener error:", err),
          );
        },
      },
      GATEWAY_DURATION_MS,
      currentAbortController.signal,
    );

    console.log("Gateway listener started (legacy mode), waiting for duration...");
    await new Promise((resolve) =>
      setTimeout(resolve, GATEWAY_DURATION_MS),
    );
    console.log("Gateway listener duration elapsed, restarting...");
    runListener(discord);
  } catch (error) {
    console.error("Gateway listener failed:", error);
    await new Promise((resolve) =>
      setTimeout(resolve, RESTART_DELAY_MS),
    );
    runListener(discord);
  }
}
