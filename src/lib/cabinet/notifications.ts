export interface CabinetNotification {
  id: string;
  kind: "moderation" | "comment" | "duel";
  text: string;
  href: string;
}

export function buildCabinetNotifications(params: {
  pendingModerationCount: number;
  recentComments: Array<{ id: string; authorName: string; workTitle: string; workSlug: string }>;
  activeDuels: Array<{ id: string; title: string; status: string }>;
}): CabinetNotification[] {
  const items: CabinetNotification[] = [];

  if (params.pendingModerationCount > 0) {
    items.push({
      id: "mod-queue",
      kind: "moderation",
      text: `На проверке ожидает произведений: ${params.pendingModerationCount}.`,
      href: "/cabinet",
    });
  }

  for (const duel of params.activeDuels) {
    const label =
      duel.status === "writing"
        ? "Дуэль на этапе написания текста"
        : "Идёт голосование в вашей дуэли";
    items.push({
      id: `duel-${duel.id}`,
      kind: "duel",
      text: `${label}: «${duel.title}»`,
      href: `/duels/${duel.id}`,
    });
  }

  for (const comment of params.recentComments) {
    items.push({
      id: `comment-${comment.id}`,
      kind: "comment",
      text: `${comment.authorName} прокомментировал(а) «${comment.workTitle}»`,
      href: `/works/${comment.workSlug}`,
    });
  }

  return items;
}
