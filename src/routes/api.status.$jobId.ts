import { createFileRoute } from '@tanstack/react-router'
import { db } from '../../db/index.js'
import { videoJobs } from '../../db/schema.js'
import { eq } from 'drizzle-orm'
import { advanceJobStage } from '../lib/ai-pipeline.js'

export const Route = createFileRoute('/api/status/$jobId')({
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

          // Advance stage for non-script stages (script is done by initiateProcessing)
          if (
            job.status === 'processing' &&
            job.stage !== 'generating_script'
          ) {
            await advanceJobStage(jobId)
            // Re-fetch after potential update
            const [updated] = await db
              .select()
              .from(videoJobs)
              .where(eq(videoJobs.id, jobId))

            return new Response(
              JSON.stringify({
                jobId: updated.id,
                status: updated.status,
                stage: updated.stage,
                progress: updated.progress,
                error: updated.error,
              }),
              { headers: { 'Content-Type': 'application/json' } }
            )
          }

          return new Response(
            JSON.stringify({
              jobId: job.id,
              status: job.status,
              stage: job.stage,
              progress: job.progress,
              error: job.error,
            }),
            { headers: { 'Content-Type': 'application/json' } }
          )
        } catch (error: any) {
          console.error('Status error:', error)
          return new Response(
            JSON.stringify({ error: 'Failed to get status' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          )
        }
      },
    },
  },
})
