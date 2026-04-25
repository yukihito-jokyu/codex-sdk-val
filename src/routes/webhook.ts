import type { Request, Response } from "express";
import { bot } from "../bot.js";

export async function discordWebhookHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const protocol = req.protocol;
  const host = req.get("host") || "localhost";
  const url = `${protocol}://${host}${req.originalUrl}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value) {
      headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    }
  }

  const webRequest = new Request(url, {
    method: req.method,
    headers,
    body: req.body,
  });

  try {
    console.log("Discord からの受信:", {
      method: req.method,
      url,
      bodyLength: req.body?.length,
    });

    const webResponse = await bot.webhooks.discord(webRequest, {
      waitUntil: (task: Promise<unknown>) => {
        task.catch((err: unknown) =>
          console.error("Background task failed:", err),
        );
      },
    });

    console.log("Discord への応答:", {
      status: webResponse.status,
      body: await webResponse.clone().text(),
    });

    res.status(webResponse.status);
    webResponse.headers.forEach((value, key) => {
      res.set(key, value);
    });
    const responseBody = await webResponse.text();
    res.send(responseBody);
  } catch (error) {
    console.error("Webhook handler error:", error);
    res.status(500).send("Internal Server Error");
  }
}
