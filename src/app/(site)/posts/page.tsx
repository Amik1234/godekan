import { PostFeed } from "@/components/PostFeed";
import { listPublishedPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

export default async function PostsPage() {
  const { posts, unavailable } = await listPublishedPosts("blog");

  return (
    <PostFeed
      title="Блоги авторов"
      subtitle="Заметки, размышления о литературе и творческие дневники участников клуба."
      posts={posts}
      unavailable={unavailable}
      emptyMessage="Пока нет опубликованных записей в блогах авторов."
    />
  );
}
