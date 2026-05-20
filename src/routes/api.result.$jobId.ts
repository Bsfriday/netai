import { createFileRoute } from '@tanstack/react-router'
import { db } from '../../db/index.js'
import { videoJobs } from '../../db/schema.js'
import { eq } from 'drizzle-orm'

export const Route = createFileRoute('/api/result/$jobId')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          const { jobId } = params

          const [job] = await db
            .select()
            .from(videoJobs)
            .where(eq(videoJobs.id, jobId))

          if (!job) {
            return new Response(JSON.stringify({ error: 'Job not found' }), {
              status: 404,
              headers: { 'Content-Type': 'application/json' },
            })
          }

          if (job.status !== 'complete') {
            return new Response(
              JSON.stringify({ error: 'Video not yet ready', status: job.status }),
              { status: 202, headers: { 'Content-Type': 'application/json' } }
            )
          }

          return new Response(
            JSON.stringify({
              jobId: job.id,
              prompt: job.prompt,
              style: job.style,
              duration: job.duration,
              script: job.script,
              imageUrls: job.imageUrls,
              videoUrl: job.videoUrl,
              createdAt: job.createdAt,
            }),
            { headers: { 'Content-Type': 'application/json' } }
          )
        } catch (error: any) {
          console.error('Result error:', error)
          return new Response(
            JSON.stringify({ error: 'Failed to get result' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          )
        }
      },
    },
  },
})
