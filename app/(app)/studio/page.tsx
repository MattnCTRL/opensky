import type { Metadata } from "next";
import { requireOwner } from "@/lib/auth";
import { getOwnerPosts } from "@/lib/queries";
import { getRecentComments, getBannedUsers } from "@/lib/social-queries";
import { getProfileConfig } from "@/lib/profile-queries";
import { HomeCustomizer } from "@/components/studio/home-customizer";
import { JourneyControls } from "@/components/studio/journey-controls";
import { PostComposer } from "@/components/studio/post-composer";
import {
  PostManager,
  type ManagerPost,
} from "@/components/studio/post-manager";
import {
  ModerationPanel,
  type ModComment,
  type BannedUser,
} from "@/components/studio/moderation-panel";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

export const metadata: Metadata = { title: "Studio" };
export const dynamic = "force-dynamic";

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireOwner();
  const { tab } = await searchParams;
  const [posts, recent, banned, profileConfig] = await Promise.all([
    getOwnerPosts(),
    getRecentComments(),
    getBannedUsers(),
    getProfileConfig(),
  ]);
  const defaultTab = [
    "create",
    "manage",
    "moderate",
    "home",
    "journey",
  ].includes(tab ?? "")
    ? tab!
    : "create";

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

  const modComments: ModComment[] = recent.map((c) => ({
    id: c.id,
    body: c.body,
    createdAt: c.createdAt,
    deleted: !!c.deletedAt,
    postId: c.postId,
    author: {
      id: c.author.id,
      name: c.author.name,
      image: c.author.image,
      banned: c.author.banned,
      role: c.author.role,
    },
  }));

  const bannedUsers: BannedUser[] = banned.map((u) => ({
    id: u.id,
    name: u.name,
    image: u.image,
    email: u.email,
  }));

  return (
    <div className="py-2">
      <Tabs defaultValue={defaultTab}>
        <div className="px-4 pt-2">
          <TabsList className="w-full">
            <TabsTrigger value="create" className="flex-1">
              Create
            </TabsTrigger>
            <TabsTrigger value="manage" className="flex-1">
              Manage ({managed.length})
            </TabsTrigger>
            <TabsTrigger value="moderate" className="flex-1">
              Moderate
            </TabsTrigger>
            <TabsTrigger value="home" className="flex-1">
              Home
            </TabsTrigger>
            <TabsTrigger value="journey" className="flex-1">
              Journey
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="create">
          <PostComposer />
        </TabsContent>
        <TabsContent value="manage">
          <PostManager posts={managed} />
        </TabsContent>
        <TabsContent value="moderate">
          <ModerationPanel
            comments={modComments}
            bannedUsers={bannedUsers}
          />
        </TabsContent>
        <TabsContent value="home">
          <HomeCustomizer initial={profileConfig} />
        </TabsContent>
        <TabsContent value="journey">
          <JourneyControls initialSharing={profileConfig.tracking.sharing} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
