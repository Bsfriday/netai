CREATE TABLE "video_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"prompt" text NOT NULL,
	"style" text DEFAULT 'cinematic',
	"duration" text DEFAULT '60',
	"status" text DEFAULT 'pending',
	"stage" text,
	"progress" integer DEFAULT 0,
	"script" jsonb,
	"image_urls" jsonb,
	"video_url" text,
	"stage_started_at" timestamp,
	"error" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
