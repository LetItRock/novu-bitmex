"use client";

import { Subscription } from "@/components/subscription";
import { ActionButtons } from "@/components/action-buttons";
import { novuConfig } from "@/utils/novu";
import { NovuProvider } from "@novu/nextjs/hooks";

export const SubscriptionPage = () => {
  return (
    <NovuProvider {...novuConfig}>
      <ActionButtons />
      <Subscription />
    </NovuProvider>
  );
};
