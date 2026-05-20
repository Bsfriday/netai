import { createFileRoute } from '@tanstack/react-router'
import { db } from '../../db/index.js'
import { videoJobs } from '../../db/schema.js'
import { initiateProcessing } from '../lib/ai-pipeline.js'

export const Route = createFileRoute('/api/generate')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json()
          const { prompt, style = 'cinematic', duration = '60' } = body

          if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 5) {
            return new Response(
              JSON.stringify({ error: 'Prompt must be at least 5 characters' }),
              { status: 400, headers: { 'Content-Type': 'application/json' } }
            )
          }

          // Create job in database
          const [job] = await db
            .insert(videoJobs)
            .values({
              prompt: prompt.trim(),
              style,
              duration,
              status: 'pending',
              progress: 0,
            })
            .returning()

          // Fire and forget - start processing asynchronously
          initiateProcessing(job.id, prompt.trim(), style, duration).catch(
            (err) => console.error('Pipeline error:', err)
          )

          return new Response(
            JSON.stringify({ jobId: job.id, status: 'pending' }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          )
        } catch (error: any) {
          console.error('Generate error:', error)
          return new Response(
            JSON.stringify({ error: 'Failed to create job', message: error.message }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          )
        }
      },
    },
  },
})
