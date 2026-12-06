import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import { getUserRole, isModeratorOrAdmin } from "@/lib/access/roles";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: request.headers });
    if (!user) {
      return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
    }
    if (!isModeratorOrAdmin(getUserRole(user))) {
      return NextResponse.json(
        { error: "Модерация доступна только редакции и администраторам." },
        { status: 403 },
      );
    }

    const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const nextStatus =
      raw?.status === "published"
        ? "published"
        : raw?.status === "draft"
          ? "draft"
          : null;
    if (!nextStatus) {
      return NextResponse.json({ error: "Некорректный статус модерации." }, { status: 400 });
    }

    const updated = await payload.update({
      collection: "works",
      id,
      user,
      overrideAccess: false,
      data: { status: nextStatus },
    });

    return NextResponse.json({ work: updated }, { status: 200 });
  } catch (error) {
    console.error("Moderate work error:", error);
    return NextResponse.json(
      { error: "Не удалось изменить статус произведения." },
      { status: 500 },
    );
  }
}
