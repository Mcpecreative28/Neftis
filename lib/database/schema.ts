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


export const apiRateLimits = pgTable("api_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true, mode: "date" }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export type UserProfile = typeof userProfiles.$inferSelect;
export type NewUserProfile = typeof userProfiles.$inferInsert;
export type McpConnection = typeof mcpConnections.$inferSelect;
