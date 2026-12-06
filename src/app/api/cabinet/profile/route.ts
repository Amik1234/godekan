import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import { validateCabinetProfileInput } from "@/lib/cabinet/validation";

function getErrorStatus(error: unknown): number {
  if (
    error &&
    typeof error === "object" &&
    "status" in error &&
    typeof (error as { status: unknown }).status === "number"
  ) {
    return (error as { status: number }).status;
  }
  return 500;
}

export async function PATCH(request: Request) {
  try {
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: request.headers });
    if (!user) {
      return NextResponse.json({ error: "Требуется авторизация." }, { status: 401 });
    }

    const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") {
      return NextResponse.json({ error: "Некорректный формат запроса." }, { status: 400 });
    }

    if (raw.becomeAuthor === true) {
      const updated = await payload.update({
        collection: "users",
        id: user.id,
        user,
        overrideAccess: false,
        data: { role: "author" },
      });
      return NextResponse.json({ user: updated }, { status: 200 });
    }

    const check = validateCabinetProfileInput(raw);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const updated = await payload.update({
      collection: "users",
      id: user.id,
      user,
      overrideAccess: false,
      data: check.data,
    });

    return NextResponse.json({ user: updated }, { status: 200 });
  } catch (error) {
    const status = getErrorStatus(error);
    if (status < 500 && error instanceof Error && error.message) {
      return NextResponse.json({ error: error.message }, { status });
    }
    console.error("Cabinet update profile error:", error);
    return NextResponse.json(
      { error: "Не удалось обновить профиль." },
      { status: 500 },
    );
  }
}
