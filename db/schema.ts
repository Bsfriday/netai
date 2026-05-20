import { pgTable, uuid, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const videoJobs = pgTable("video_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  prompt: text("prompt").notNull(),
  style: text("style").default("cinematic"),
  duration: text("duration").default("60"),
  status: text("status").default("pending"),
  stage: text("stage"),
  progress: integer("progress").default(0),
  script: jsonb("script"),
  imageUrls: jsonb("image_urls"),
  videoUrl: text("video_url"),
  stageStartedAt: timestamp("stage_started_at"),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type VideoJob = typeof videoJobs.$inferSelect;
export type NewVideoJob = typeof videoJobs.$inferInsert;
