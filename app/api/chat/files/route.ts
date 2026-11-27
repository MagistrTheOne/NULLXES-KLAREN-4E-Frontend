import { getAuthenticatedUser } from "@/lib/auth/server";

export async function POST(): Promise<Response> {
  if (!await getAuthenticatedUser()) return Response.json({ error: "Требуется авторизация." }, { status: 401 });
  return Response.json({ error: "Обработка PDF в KLAREN пока не подключена." }, { status: 501 });
}
