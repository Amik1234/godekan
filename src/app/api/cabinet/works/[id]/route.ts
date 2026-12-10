import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";
import { validateCabinetWorkInput } from "@/lib/cabinet/validation";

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

    const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") {
      return NextResponse.json({ error: "Некорректный формат запроса." }, { status: 400 });
    }

    const check = validateCabinetWorkInput(raw);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const updated = await payload.update({
      collection: "works",
      id,
      user,
      overrideAccess: false,
      data: {
        title: check.data.title,
        body: check.data.body,
        genre: check.data.genre,
        language: check.data.language,
        status: check.data.status,
        originalWork: check.data.originalWork,
        coverImage: check.data.coverImage,
        sourceFile: check.data.sourceFile,
      },
    });

    return NextResponse.json({ work: updated }, { status: 200 });
  } catch (error) {
    const status = getErrorStatus(error);
    if (status < 500 && error instanceof Error && error.message) {
      return NextResponse.json({ error: error.message }, { status });
    }
    console.error("Cabinet update work error:", error);
    return NextResponse.json(
      { error: "Не удалось обновить произведение." },
      { status: 500 },
    );
  }
}

export async function DELETE(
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

    await payload.delete({
      collection: "works",
      id,
      user,
      overrideAccess: false,
    });

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    const status = getErrorStatus(error);
    if (status < 500 && error instanceof Error && error.message) {
      return NextResponse.json({ error: error.message }, { status });
    }
    console.error("Cabinet delete work error:", error);
    return NextResponse.json(
      { error: "Не удалось удалить произведение." },
      { status: 500 },
    );
  }
}
