import { Chat } from "chat";
import { createDiscordAdapter } from "@chat-adapter/discord";
import { createMemoryState } from "@chat-adapter/state-memory";
import { Codex, type CodexOptions, type ThreadOptions } from "@openai/codex-sdk";

const codexOptions: CodexOptions = {};
if (process.env.CODEX_BASE_URL) codexOptions.baseUrl = process.env.CODEX_BASE_URL;
if (process.env.CODEX_API_KEY) codexOptions.apiKey = process.env.CODEX_API_KEY;

const codex = new Codex(codexOptions);

const threadOptions: ThreadOptions = {
  skipGitRepoCheck: true,
  networkAccessEnabled: true,
  sandboxMode: "danger-full-access",
  webSearchMode: "live",
};
if (process.env.CODEX_MODEL) threadOptions.model = process.env.CODEX_MODEL;

function stripMentions(text: string): string {
  return text.replace(/<@\d+>/g, "").trim();
}

export const bot = new Chat({
  userName: "echo-bot",
  adapters: {
    discord: createDiscordAdapter(),
  },
  state: createMemoryState(),
}).registerSingleton();

bot.onNewMention(async (thread, message) => {
  console.log("onNewMention fired:", { threadId: thread.id, text: message.text });
  await thread.subscribe();
  await thread.startTyping();
  try {
    const codexThread = codex.startThread(threadOptions);
    const result = await codexThread.run(stripMentions(message.text));
    console.log("Codex response:", result.finalResponse);
    await thread.post(result.finalResponse);
  } catch (error) {
    console.error("Codex error:", error);
    await thread.post("エラーが発生しました。しばらくしてから再度お試しください。");
  }
});

bot.onSubscribedMessage(async (thread, message) => {
  console.log("onSubscribedMessage fired:", {
    threadId: thread.id,
    text: message.text,
  });
  await thread.startTyping();
  try {
    const codexThread = codex.startThread(threadOptions);
    const result = await codexThread.run(message.text);
    console.log("Codex response:", result.finalResponse);
    await thread.post(result.finalResponse);
  } catch (error) {
    console.error("Codex error:", error);
    await thread.post("エラーが発生しました。しばらくしてから再度お試しください。");
  }
});

bot.onSlashCommand("ask", async (event) => {
  console.log("onSlashCommand /ask fired:", {
    text: event.text,
    command: event.command,
  });
  try {
    const codexThread = codex.startThread(threadOptions);
    const result = await codexThread.run(event.text);
    console.log("Codex response:", result.finalResponse);
    await event.channel.post(result.finalResponse);
  } catch (error) {
    console.error("Codex error:", error);
    await event.channel.post("エラーが発生しました。しばらくしてから再度お試しください。");
  }
});

export async function registerSlashCommands(): Promise<void> {
  const applicationId = process.env.DISCORD_APPLICATION_ID;
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!applicationId || !botToken) return;

  const commands = [
    {
      name: "ask",
      description: "質問を投稿します",
      options: [
        {
          name: "question",
          description: "質問内容",
          type: 3,
          required: true,
        },
      ],
    },
  ];

  const guildId = process.env.DISCORD_GUILD_ID;
  const endpoint = guildId
    ? `https://discord.com/api/v10/applications/${applicationId}/guilds/${guildId}/commands`
    : `https://discord.com/api/v10/applications/${applicationId}/commands`;

  const res = await fetch(endpoint, {
    method: "PUT",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
  });

  if (res.ok) {
    console.log("Slash commands registered:", commands.map((c) => `/${c.name}`), guildId ? "(guild)" : "(global)");
  } else {
    console.error("Failed to register slash commands:", await res.text());
  }
}
