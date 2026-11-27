import { requireVoiceUser } from "@/lib/voice/server/auth";

export async function POST(): Promise<Response> {
  const user = await requireVoiceUser();
  if (user instanceof Response) return user;
  const message = "Распознавание речи в текстовом чате пока не подключено. Доступен видеозвонок.";
  return Response.json({ ready: false, message, error: message }, { status: 503 });
}
