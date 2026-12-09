import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  integer,
  doublePrecision,
  boolean,
  jsonb,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ------------------------------------------------------------------ */
/* Enums                                                               */
/* ------------------------------------------------------------------ */

export const userRole = pgEnum("user_role", ["owner", "friend"]);
export const postType = pgEnum("post_type", ["photo", "video", "carousel"]);
export const postStatus = pgEnum("post_status", [
  "draft",
  "scheduled",
  "published",
  "archived",
]);
export const mediaKind = pgEnum("media_kind", ["image", "video"]);
export const reactionTarget = pgEnum("reaction_target", ["post", "comment"]);
export const reactionType = pgEnum("reaction_type", [
  "like",
  "love",
  "laugh",
  "wow",
  "sad",
]);

const cuid = () => text().$defaultFn(() => crypto.randomUUID());

/* ------------------------------------------------------------------ */
/* Auth.js tables (Drizzle adapter contract)                           */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: cuid().primaryKey(),
  name: text(),
  email: text().notNull().unique(),
  emailVerified: timestamp({ mode: "date" }),
  image: text(),
  // app-specific:
  /** scrypt hash for email/password accounts; null for OAuth-only users. */
  passwordHash: text(),
  /** User-set avatar (takes precedence over the OAuth `image`). */
  avatarUrl: text(),
  /** One optional external link shown on the user's comments. */
  link: text(),
  /**
   * When the password was last changed (e.g. via reset). Sessions (JWTs)
   * issued before this are treated as invalid, so a reset logs out old
   * sessions. Null for accounts that have never set/changed a password.
   */
  passwordChangedAt: timestamp({ mode: "date" }),
  role: userRole().notNull().default("friend"),
  banned: boolean().notNull().default(false),
  createdAt: timestamp({ mode: "date" }).notNull().defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text().notNull(),
    provider: text().notNull(),
    providerAccountId: text().notNull(),
    refresh_token: text(),
    access_token: text(),
    expires_at: integer(),
    token_type: text(),
    scope: text(),
    id_token: text(),
    session_state: text(),
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.providerAccountId] }),
    index("accounts_user_idx").on(t.userId),
  ],
);

export const sessions = pgTable("sessions", {
  sessionToken: text().primaryKey(),
  userId: text()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp({ mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text().notNull(),
    token: text().notNull(),
    expires: timestamp({ mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

/**
 * Single-use password-reset tokens. Only the SHA-256 hash of the token is
 * stored, so a database read never yields a usable reset link. Rows are
 * deleted on use and can be swept once expired.
 */
export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: cuid().primaryKey(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** SHA-256 hex of the raw token that was emailed to the user. */
    tokenHash: text().notNull().unique(),
    expires: timestamp({ mode: "date" }).notNull(),
    createdAt: timestamp({ mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    index("prt_user_idx").on(t.userId),
    index("prt_expires_idx").on(t.expires),
  ],
);

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

/* ------------------------------------------------------------------ */
/* App tables                                                          */
/* ------------------------------------------------------------------ */

export const posts = pgTable(
  "posts",
  {
    id: cuid().primaryKey(),
    type: postType().notNull().default("photo"),
    caption: text(),
    location: text(),
    status: postStatus().notNull().default("draft"),
    pinned: boolean().notNull().default(false),
    /** When a scheduled post should go live. */
    publishAt: timestamp({ mode: "date" }),
    /** Set when status flips to "published". Drives the feed ordering. */
    publishedAt: timestamp({ mode: "date" }),
    createdAt: timestamp({ mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp({ mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("posts_feed_idx").on(t.status, t.publishedAt),
    index("posts_pinned_idx").on(t.pinned),
  ],
);

export const media = pgTable(
  "media",
  {
    id: cuid().primaryKey(),
    postId: text()
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    kind: mediaKind().notNull(),
    url: text().notNull(),
    /** Poster/thumbnail frame for videos. */
    posterUrl: text(),
    width: integer(),
    height: integer(),
    /** Tiny base64 blur placeholder for instant-load images. */
    blurData: text(),
    durationSec: integer(),
    /** Accessibility alt text. */
    alt: text(),
    /** Order within a carousel. */
    position: integer().notNull().default(0),
  },
  (t) => [index("media_post_idx").on(t.postId, t.position)],
);

export const comments = pgTable(
  "comments",
  {
    id: cuid().primaryKey(),
    postId: text()
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Null = top-level comment; set = reply to another comment. */
    parentId: text(),
    body: text().notNull(),
    /** Soft delete so threads stay intact. */
    deletedAt: timestamp({ mode: "date" }),
    createdAt: timestamp({ mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp({ mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("comments_post_idx").on(t.postId, t.createdAt),
    index("comments_parent_idx").on(t.parentId),
  ],
);

export const reactions = pgTable(
  "reactions",
  {
    id: cuid().primaryKey(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    target: reactionTarget().notNull(),
    targetId: text().notNull(),
    type: reactionType().notNull().default("like"),
    createdAt: timestamp({ mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    // one reaction per user per target (type can be updated)
    uniqueIndex("reactions_unique_idx").on(t.userId, t.target, t.targetId),
    index("reactions_target_idx").on(t.target, t.targetId),
  ],
);

/* ------------------------------------------------------------------ */
/* Customizable Home (MySpace-style profile)                           */
/* ------------------------------------------------------------------ */

/** Single-row table holding the owner's Home page configuration. */
export const profile = pgTable("profile", {
  id: text().primaryKey().default("singleton"),
  config: jsonb().$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp({ mode: "date" })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** Old-school guestbook entries left on the Home page. */
export const guestbook = pgTable(
  "guestbook",
  {
    id: cuid().primaryKey(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text().notNull(),
    deletedAt: timestamp({ mode: "date" }),
    createdAt: timestamp({ mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("guestbook_created_idx").on(t.createdAt)],
);

/* ------------------------------------------------------------------ */
/* Location history                                                    */
/* ------------------------------------------------------------------ */

/** GPS fixes recorded on the road. Retained as data; nothing reads or writes it. */
export const locations = pgTable(
  "locations",
  {
    id: cuid().primaryKey(),
    lat: doublePrecision().notNull(),
    lng: doublePrecision().notNull(),
    /** Device timestamp the fix was taken (OwnTracks `tst`). */
    recordedAt: timestamp({ mode: "date" }).notNull(),
    /** Horizontal accuracy in meters, if reported. */
    accuracy: integer(),
    /** Speed in meters/second, if reported. */
    speedMps: doublePrecision(),
    /** Device battery percentage, if reported. */
    battery: integer(),
    /** Where the fix came from: "owntracks" | "overland" | "manual". */
    source: text().notNull().default("owntracks"),
    createdAt: timestamp({ mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    index("locations_recorded_idx").on(t.recordedAt),
    // Dedupe identical fixes re-sent by a retrying phone app.
    uniqueIndex("locations_dedupe_idx").on(t.recordedAt, t.lat, t.lng, t.source),
  ],
);

/* ------------------------------------------------------------------ */
/* Abuse control                                                       */
/* ------------------------------------------------------------------ */

/**
 * Fixed-window request counters. `key` names the action and the caller
 * (for example `signup:ip:203.0.113.7`); one row per key per window.
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text().notNull(),
    windowStart: timestamp({ mode: "date" }).notNull(),
    count: integer().notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.key, t.windowStart] }),
    index("rate_limits_window_idx").on(t.windowStart),
  ],
);

// Every table enables row-level security and defines no policies. The app
// connects as the database owner, which bypasses RLS; the hosted REST API
// roles do not, so they can read and write nothing here. Set here rather
// than chained on each definition so the Auth.js adapter keeps the full
// table types.
for (const table of [
  users,
  accounts,
  sessions,
  verificationTokens,
  passwordResetTokens,
  posts,
  media,
  comments,
  reactions,
  profile,
  guestbook,
  locations,
  rateLimits,
]) {
  table.enableRLS();
}

/* ------------------------------------------------------------------ */
/* Relations                                                           */
/* ------------------------------------------------------------------ */

export const postsRelations = relations(posts, ({ many }) => ({
  media: many(media),
  comments: many(comments),
}));

export const mediaRelations = relations(media, ({ one }) => ({
  post: one(posts, { fields: [media.postId], references: [posts.id] }),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  post: one(posts, { fields: [comments.postId], references: [posts.id] }),
  author: one(users, { fields: [comments.userId], references: [users.id] }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: "thread",
  }),
  replies: many(comments, { relationName: "thread" }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  comments: many(comments),
  reactions: many(reactions),
  guestbook: many(guestbook),
}));

export const guestbookRelations = relations(guestbook, ({ one }) => ({
  author: one(users, { fields: [guestbook.userId], references: [users.id] }),
}));

/* ------------------------------------------------------------------ */
/* Inferred types                                                      */
/* ------------------------------------------------------------------ */

export type User = typeof users.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
export type Media = typeof media.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Reaction = typeof reactions.$inferSelect;
export type Profile = typeof profile.$inferSelect;
export type GuestbookEntry = typeof guestbook.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type NewLocation = typeof locations.$inferInsert;
