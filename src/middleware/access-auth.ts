import type { ExecutionContext } from 'hono'
import { defineMiddleware } from 'hono/handler'
import type { Bindings } from '../env'
import { errorResponse } from '../http/errors'

/** Requires a native Cloudflare Access context whose AUD matches ACCESS_AUD. */
export const requireAccess = defineMiddleware<{ Bindings: Bindings }>(async (c, next) => {
  const expectedAud = c.env.ACCESS_AUD?.trim()
  if (!expectedAud) return errorResponse(c, 'access_not_configured', 503)

  // Only the runtime-provided context is read; no request header becomes trusted input.
  let access: ExecutionContext['access']
  try {
    access = c.executionCtx.access
  } catch {
    // Hono throws when called without an ExecutionContext (e.g. app.request()).
    return errorResponse(c, 'access_required', 403)
  }
  if (!access) return errorResponse(c, 'access_required', 403)
  if (access.aud !== expectedAud) return errorResponse(c, 'access_forbidden', 403)

  await next()
})
