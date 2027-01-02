import { sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  integer,
  jsonb,
  pgSchema,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const neonAuth = pgSchema("neon_auth");

export const authUser = neonAuth.table("user", {
  id: uuid("id").defaultRandom().primaryKey().notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  emailVerified: boolean("emailVerified").notNull(),
  image: text("image"),
  createdAt: timestamp("createdAt", { withTimezone: true, mode: "date" })
    .default(sql`CURRENT_TIMESTAMP`)
    .notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true, mode: "date" })
    .default(sql`CURRENT_TIMESTAMP`)
    .notNull(),
  role: text("role"),
  banned: boolean("banned"),
  banReason: text("banReason"),
  banExpires: timestamp("banExpires", { withTimezone: true, mode: "date" }),
});

export const userProfiles = pgTable(
  "user_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    userId: uuid("user_id").notNull(),
    displayName: text("display_name"),
    locale: text("locale").default("id").notNull(),
    timezone: text("timezone"),
    onboardingCompleted: boolean("onboarding_completed").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("user_profiles_user_id_unique").on(table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [authUser.id],
      name: "user_profiles_user_id_neon_auth_user_id_fk",
    }).onDelete("cascade"),
  ],
);

export const mcpConnections = pgTable(
  "mcp_connections",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    userId: uuid("user_id").notNull(),
    name: text("name").notNull(),
    url: text("url").notNull(),
    auth: text("auth").notNull(),
    catalogId: text("catalog_id"),
    secretCiphertext: text("secret_ciphertext").notNull(),
    secretIv: text("secret_iv").notNull(),
    secretTag: text("secret_tag").notNull(),
    keyVersion: text("key_version").notNull().default("v1"),
    tools: jsonb("tools").$type<{ name: string; description: string; schema: Record<string, unknown> }[]>().notNull().default([]),
    enabledTools: jsonb("enabled_tools").$type<string[]>().notNull().default([]),
    enabled: boolean("enabled").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [authUser.id],
      name: "mcp_connections_user_id_neon_auth_user_id_fk",
    }).onDelete("cascade"),
  ],
);


export const aiConnections = pgTable(
  "ai_connections",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    userId: uuid("user_id").notNull(),
    label: text("label").notNull(),
    baseUrl: text("base_url").notNull(),
    selectedModel: text("selected_model").notNull(),
    models: jsonb("models").$type<{ id: string; ok: boolean | null; note: string }[]>().notNull().default([]),
    secretCiphertext: text("secret_ciphertext").notNull(),
    secretIv: text("secret_iv").notNull(),
    secretTag: text("secret_tag").notNull(),
    keyVersion: text("key_version").notNull().default("v1"),
    enabled: boolean("enabled").notNull().default(true),
    state: text("state").notNull().default("new"),
    note: text("note").notNull().default(""),
    balance: text("balance").notNull().default(""),
    empty: boolean("empty").notNull().default(false),
    limits: text("limits").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [authUser.id],
      name: "ai_connections_user_id_neon_auth_user_id_fk",
    }).onDelete("cascade"),
  ],
);

export const workspaceMemories = pgTable(
  "workspace_memories",
  {
    id: text("id").notNull(),
    userId: uuid("user_id").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull(),
  },
  (table) => [
    unique("workspace_memories_user_id_id_unique").on(table.userId, table.id),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [authUser.id],
      name: "workspace_memories_user_id_neon_auth_user_id_fk",
    }).onDelete("cascade"),
  ],
);

export type AiConnection = typeof aiConnections.$inferSelect;

export const usageEvents = pgTable(
  "usage_events",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    userId: uuid("user_id").notNull(),
    requestId: text("request_id").notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").default(0).notNull(),
    outputTokens: integer("output_tokens").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    usageSource: text("usage_source").default("reported").notNull(),
    connectionId: text("connection_id"),
    connectionName: text("connection_name"),
    connectionHost: text("connection_host"),
  },
  (table) => [
    unique("usage_events_request_id_key").on(table.requestId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [authUser.id],
      name: "usage_events_user_id_neon_auth_user_id_fkey",
    }).onDelete("cascade"),
  ],
);

export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    body: text("body").notNull(),
    status: text("status").default("draft").notNull(),
    pinned: boolean("pinned").default(false).notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" }),
    authorUserId: uuid("author_user_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }),
    giftLabel: text("gift_label"),
    giftBaseUrl: text("gift_base_url"),
    giftModel: text("gift_model"),
    giftCiphertext: text("gift_ciphertext"),
    giftIv: text("gift_iv"),
    giftTag: text("gift_tag"),
    giftKeyVersion: text("gift_key_version"),
    giftClaimLimit: integer("gift_claim_limit"),
  },
  (table) => [
    unique("announcements_slug_key").on(table.slug),
    foreignKey({
      columns: [table.authorUserId],
      foreignColumns: [authUser.id],
      name: "announcements_author_user_id_fkey",
    }).onDelete("restrict"),
  ],
);

export const announcementClaims = pgTable(
  "announcement_claims",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    announcementId: uuid("announcement_id").notNull(),
    userId: uuid("user_id").notNull(),
    connectionId: uuid("connection_id"),
    claimedAt: timestamp("claimed_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    unique("announcement_claims_announcement_id_user_id_key").on(table.announcementId, table.userId),
    foreignKey({
      columns: [table.announcementId],
      foreignColumns: [announcements.id],
      name: "announcement_claims_announcement_id_fkey",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [authUser.id],
      name: "announcement_claims_user_id_fkey",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.connectionId],
      foreignColumns: [aiConnections.id],
      name: "announcement_claims_connection_id_fkey",
    }).onDelete("set null"),
  ],
);

export const apiRateLimits = pgTable("api_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true, mode: "date" }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export type UserProfile = typeof userProfiles.$inferSelect;
export type NewUserProfile = typeof userProfiles.$inferInsert;
export type McpConnection = typeof mcpConnections.$inferSelect;
