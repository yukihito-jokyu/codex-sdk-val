import { Codex } from "@openai/codex-sdk";

const codex = new Codex();
const thread = codex.startThread();

const { events } = await thread.runStreamed(
  "git statusで何が出るか教えてください",
);

for await (const event of events) {
  switch (event.type) {
    case "item.completed":
      console.log("item", event.item);
      break;
    case "turn.completed":
      console.log("usage", event.usage);
      break;
  }
}
