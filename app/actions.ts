"use server";

import { Novu } from "@novu/api";

export async function triggerPriceAlert(symbol: string, movement: number, timespan: string) {
  const novu = new Novu({ secretKey: process.env.NOVU_SECRET_KEY, serverURL: "https://api.novu-staging.co" });

  try {
    await novu.trigger({
      workflowId: "price-movement",
      to: [{ type: "Topic", topicKey: "price-movement" }],
      payload: {
        symbol,
        direction: "up",
        movement,
        timespan: timespan.includes("D")
          ? { days: parseInt(timespan.replace("D", "")) }
          : { hours: parseInt(timespan.replace("H", "")) },
      },
    });

    return { success: true, message: "Alert triggered successfully!" };
  } catch (error) {
    console.error("Error triggering alert:", error);

    return { success: false, message: "Failed to trigger alert" };
  }
}
