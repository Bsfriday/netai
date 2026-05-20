import Anthropic from "@anthropic-ai/sdk";
import { db } from "../../db/index.js";
import { videoJobs } from "../../db/schema.js";
import { eq } from "drizzle-orm";

const anthropic = new Anthropic();

export interface Scene {
  id: number;
  title: string;
  description: string;
  imagePrompt: string;
  narration: string;
  duration: number;
  mood: string;
}

export interface VideoScript {
  title: string;
  synopsis: string;
  totalDuration: number;
  narration: string;
  scenes: Scene[];
}

export async function generateScript(
  prompt: string,
  style: string,
  durationSecs: number
): Promise<VideoScript> {
  const sceneCount = Math.min(Math.max(Math.floor(durationSecs / 10), 3), 12);

  const systemPrompt = `You are a professional video scriptwriter and director.
Generate compelling, cinematic video scripts in JSON format.
Style guide for "${style}":
- cinematic: dramatic, epic, movie-quality narration
- anime: vibrant, emotional, dynamic action sequences
- documentary: informative, authoritative, factual
- ads: punchy, energetic, persuasive`;

  const userPrompt = `Create a ${style} video script for: "${prompt}"

Target duration: ${durationSecs} seconds with exactly ${sceneCount} scenes.

Return ONLY valid JSON in this exact structure:
{
  "title": "Video title",
  "synopsis": "One paragraph synopsis",
  "totalDuration": ${durationSecs},
  "narration": "Full narration text for the entire video",
  "scenes": [
    {
      "id": 1,
      "title": "Scene title",
      "description": "What happens visually in this scene",
      "imagePrompt": "Detailed image generation prompt for this scene (include style, lighting, composition)",
      "narration": "Narration text for this specific scene",
      "duration": 10,
      "mood": "tense/uplifting/dramatic/peaceful/exciting"
    }
  ]
}

Make it compelling, specific, and true to the "${style}" style. Each scene duration should sum to ${durationSecs}.`;

  const message = await anthropic.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 4096,
    messages: [{ role: "user", content: userPrompt }],
    system: systemPrompt,
  });

  const text =
    message.content[0].type === "text" ? message.content[0].text : "";

  // Extract JSON from response
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Failed to parse script JSON from AI response");

  return JSON.parse(jsonMatch[0]) as VideoScript;
}

// Generates a gradient-based placeholder color scheme for each scene
export function getSceneGradient(mood: string, sceneId: number): string {
  const gradients: Record<string, string> = {
    tense: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
    uplifting: "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
    dramatic: "linear-gradient(135deg, #2c3e50 0%, #e74c3c 100%)",
    peaceful: "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
    exciting: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
    default: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  };
  return gradients[mood] || gradients.default;
}

export async function advanceJobStage(jobId: string): Promise<void> {
  const [job] = await db
    .select()
    .from(videoJobs)
    .where(eq(videoJobs.id, jobId));

  if (!job || job.status === "complete" || job.status === "failed") return;

  const now = new Date();
  const stageElapsed = job.stageStartedAt
    ? (now.getTime() - new Date(job.stageStartedAt).getTime()) / 1000
    : 0;

  switch (job.stage) {
    case "generating_script": {
      // This stage is handled by initiateProcessing - skip if already done
      break;
    }

    case "generating_visuals": {
      // Simulate visual generation (2-4s per scene)
      const script = job.script as VideoScript | null;
      const sceneCount = script?.scenes?.length || 5;
      const requiredTime = sceneCount * 1.5;

      if (stageElapsed >= requiredTime) {
        // Create placeholder image data for each scene
        const imageUrls = script?.scenes?.map((scene) => ({
          sceneId: scene.id,
          gradient: getSceneGradient(scene.mood, scene.id),
          placeholder: true,
        }));

        await db
          .update(videoJobs)
          .set({
            stage: "generating_voiceover",
            progress: 65,
            imageUrls: imageUrls as any,
            stageStartedAt: now,
            updatedAt: now,
          })
          .where(eq(videoJobs.id, jobId));
      } else {
        // Update progress within stage
        const stageProgress = Math.min(stageElapsed / requiredTime, 0.99);
        const progress = Math.floor(35 + stageProgress * 30);
        await db
          .update(videoJobs)
          .set({ progress, updatedAt: now })
          .where(eq(videoJobs.id, jobId));
      }
      break;
    }

    case "generating_voiceover": {
      // Simulate voiceover synthesis (3s)
      if (stageElapsed >= 3) {
        await db
          .update(videoJobs)
          .set({
            stage: "rendering_video",
            progress: 78,
            stageStartedAt: now,
            updatedAt: now,
          })
          .where(eq(videoJobs.id, jobId));
      } else {
        const progress = Math.floor(65 + (stageElapsed / 3) * 13);
        await db
          .update(videoJobs)
          .set({ progress, updatedAt: now })
          .where(eq(videoJobs.id, jobId));
      }
      break;
    }

    case "rendering_video": {
      // Simulate FFmpeg rendering (5s)
      if (stageElapsed >= 5) {
        const script = job.script as VideoScript | null;
        const videoUrl = `/result/${jobId}/play`;

        await db
          .update(videoJobs)
          .set({
            status: "complete",
            stage: null,
            progress: 100,
            videoUrl,
            updatedAt: now,
          })
          .where(eq(videoJobs.id, jobId));
      } else {
        const progress = Math.floor(78 + (stageElapsed / 5) * 22);
        await db
          .update(videoJobs)
          .set({ progress, updatedAt: now })
          .where(eq(videoJobs.id, jobId));
      }
      break;
    }
  }
}

export async function initiateProcessing(
  jobId: string,
  prompt: string,
  style: string,
  duration: string
): Promise<void> {
  const durationSecs = parseInt(duration) || 60;

  try {
    await db
      .update(videoJobs)
      .set({
        status: "processing",
        stage: "generating_script",
        progress: 5,
        stageStartedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(videoJobs.id, jobId));

    // Generate script with real AI
    const script = await generateScript(prompt, style, durationSecs);

    await db
      .update(videoJobs)
      .set({
        stage: "generating_visuals",
        progress: 35,
        script: script as any,
        stageStartedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(videoJobs.id, jobId));
  } catch (error: any) {
    await db
      .update(videoJobs)
      .set({
        status: "failed",
        error: error.message || "Script generation failed",
        updatedAt: new Date(),
      })
      .where(eq(videoJobs.id, jobId));
  }
}
