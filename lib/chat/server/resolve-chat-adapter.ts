import "server-only";

import type { ChatAdapter } from "@/lib/chat/chat-provider";
import { KlarenChatAdapter } from "@/lib/chat/server/klaren-adapter";
export type ChatProviderId = "klaren";
export function resolveChatProvider(): ChatProviderId { return "klaren"; }

export function isKlarenProviderConfigured(): boolean {
  return Boolean(process.env.KLAREN_API_URL?.trim() && process.env.KLAREN_MODEL?.trim());
}

export function resolveChatAdapter(): ChatAdapter {
  if (!isKlarenProviderConfigured()) throw new Error("Missing KLAREN inference configuration.");
  return new KlarenChatAdapter();
}

export function describeActiveChatRuntime(): {
  provider: ChatProviderId;
  product: "KLAREN 4E";
  developer: "NULLXES GROUP";
  inferenceHost: "RunPod";
  modelLabel: string;
  klarenConfigured: boolean;
  modalities: {
    text: boolean;
    vision: boolean;
    audio: boolean;
    imagine: boolean;
  };
  modelRevision: string | null;
  status: "connected_proxy" | "staging_pending" | "not_configured";
} {
  const provider = resolveChatProvider();
  const klarenConfigured = isKlarenProviderConfigured();

  return {
    provider, product: "KLAREN 4E", developer: "NULLXES GROUP", inferenceHost: "RunPod",
    modelLabel: process.env.KLAREN_MODEL?.trim() || "klaren-4e",
    klarenConfigured, modalities: { text: klarenConfigured, vision: false, audio: false, imagine: false },
    modelRevision: process.env.KLAREN_MODEL_REVISION?.trim() || null,
    status: klarenConfigured ? "connected_proxy" : "not_configured",
  };
}
