import config from "@payload-config";
import { NextResponse } from "next/server";
import { getPayload } from "payload";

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
      collection: "posts",
      id,
      user,
      overrideAccess: false,
    });

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error("Cabinet delete blog error:", error);
    return NextResponse.json(
      { error: "Не удалось удалить запись." },
      { status: 500 },
    );
  }
}
