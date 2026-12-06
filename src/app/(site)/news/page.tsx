import { PostFeed } from "@/components/PostFeed";
import { listPublishedPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const { posts, unavailable } = await listPublishedPosts("news");

  return (
    <PostFeed
      title="Новости клуба"
      subtitle="Объявления редакции, литературные встречи, конкурсы и обновления годекана."
      posts={posts}
      unavailable={unavailable}
      emptyMessage="Пока нет опубликованных новостей клуба."
      vignetteSrc="/images/journal-cover.jpg"
      vignetteAlt="Новости журнала Бумажный годекан"
    />
  );
}
