import type { Metadata } from "next";
import { requireOwner } from "@/lib/auth";
import { getOwnerPosts } from "@/lib/queries";
import { PostComposer } from "@/components/studio/post-composer";
import {
  PostManager,
  type ManagerPost,
} from "@/components/studio/post-manager";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

export const metadata: Metadata = { title: "Studio" };
export const dynamic = "force-dynamic";

export default async function StudioPage() {
  await requireOwner();
  const posts = await getOwnerPosts();

  const managed: ManagerPost[] = posts.map((p) => ({
    id: p.id,
    status: p.status,
    pinned: p.pinned,
    caption: p.caption,
    cover: p.media[0]
      ? {
          url: p.media[0].url,
          kind: p.media[0].kind,
          posterUrl: p.media[0].posterUrl,
        }
      : null,
  }));

  return (
    <div className="py-2">
      <Tabs defaultValue="create">
        <div className="px-4 pt-2">
          <TabsList className="w-full">
            <TabsTrigger value="create" className="flex-1">
              Create
            </TabsTrigger>
            <TabsTrigger value="manage" className="flex-1">
              Manage ({managed.length})
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="create">
          <PostComposer />
        </TabsContent>
        <TabsContent value="manage">
          <PostManager posts={managed} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
