import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  password_hash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  user_id: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token_hash: text("token_hash").notNull().unique(),
  expires_at: text("expires_at").notNull(),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const passwordResetTokens = sqliteTable("password_reset_tokens", {
  id: text("id").primaryKey(),
  user_id: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token_hash: text("token_hash").notNull().unique(),
  expires_at: text("expires_at").notNull(),
  used_at: text("used_at"),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const profiles = sqliteTable("profiles", {
  id: text("id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  full_name: text("full_name"),
  phone: text("phone"),
  avatar_url: text("avatar_url"),
  preferred_language: text("preferred_language").default("en"),
  account_status: text("account_status").notNull().default("active"),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const analyses = sqliteTable("analyses", {
  id: text("id").primaryKey(),
  user_id: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  input_type: text("input_type").notNull(),
  headline: text("headline"),
  original_text: text("original_text"),
  extracted_text: text("extracted_text"),
  source_url: text("source_url"),
  source_name: text("source_name"),
  author: text("author"),
  language: text("language").default("en"),
  verdict: text("verdict"),
  predicted_label: text("predicted_label").notNull(),
  confidence_score: real("confidence_score").notNull().default(0),
  confidence_level: text("confidence_level").notNull().default("low"),
  misinformation_risk_score: real("misinformation_risk_score").default(0),
  summary: text("summary"),
  authenticity_score: real("authenticity_score").default(0),
  evidence_score: real("evidence_score").default(0),
  source_credibility_score: real("source_credibility_score").default(0),
  clickbait_score: real("clickbait_score").default(0),
  manipulation_score: real("manipulation_score").default(0),
  sentiment: text("sentiment"),
  bias_indicators: text("bias_indicators", { mode: "json" }).$type<string[]>().default([]),
  claims: text("claims", { mode: "json" }).$type<string[]>().default([]),
  keywords: text("keywords", { mode: "json" }).$type<string[]>().default([]),
  entities: text("entities", { mode: "json" }).$type<string[]>().default([]),
  extracted_claims: text("extracted_claims", { mode: "json" }).$type<unknown[]>().default([]),
  search_queries: text("search_queries", { mode: "json" }).$type<string[]>().default([]),
  sources: text("sources", { mode: "json" }).$type<unknown[]>().default([]),
  claim_results: text("claim_results", { mode: "json" }).$type<unknown[]>().default([]),
  red_flags: text("red_flags", { mode: "json" }).$type<string[]>().default([]),
  missing_information: text("missing_information", { mode: "json" }).$type<string[]>().default([]),
  recommendation: text("recommendation"),
  error_code: text("error_code"),
  explanation: text("explanation"),
  limitations: text("limitations"),
  model_name: text("model_name"),
  model_version: text("model_version"),
  processing_ms: integer("processing_ms"),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const evidenceItems = sqliteTable("evidence_items", {
  id: text("id").primaryKey(),
  analysis_id: text("analysis_id")
    .notNull()
    .references(() => analyses.id, { onDelete: "cascade" }),
  title: text("title"),
  source_name: text("source_name"),
  source_url: text("source_url"),
  publication_date: text("publication_date"),
  evidence_type: text("evidence_type"),
  stance: text("stance"),
  relevance_score: real("relevance_score").default(0),
  credibility_score: real("credibility_score").default(0),
  summary: text("summary"),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const feedback = sqliteTable("feedback", {
  id: text("id").primaryKey(),
  user_id: text("user_id").references(() => users.id, { onDelete: "set null" }),
  analysis_id: text("analysis_id").references(() => analyses.id, { onDelete: "set null" }),
  category: text("category").notNull().default("general"),
  rating: integer("rating"),
  subject: text("subject"),
  message: text("message").notNull(),
  status: text("status").notNull().default("open"),
  admin_response: text("admin_response"),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  user_id: text("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  target_type: text("target_type"),
  target_id: text("target_id"),
  metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>().default({}),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const datasets = sqliteTable("datasets", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  default_label: text("default_label"),
  source: text("source"),
  created_by: text("created_by").references(() => users.id, { onDelete: "set null" }),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const datasetSamples = sqliteTable("dataset_samples", {
  id: text("id").primaryKey(),
  dataset_id: text("dataset_id")
    .notNull()
    .references(() => datasets.id, { onDelete: "cascade" }),
  headline: text("headline"),
  content: text("content").notNull(),
  label: text("label").notNull(),
  source_url: text("source_url"),
  notes: text("notes"),
  created_at: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const userRoles = sqliteTable(
  "user_roles",
  {
    id: text("id").primaryKey(),
    user_id: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    created_at: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex("user_roles_user_role_idx").on(table.user_id, table.role)],
);
