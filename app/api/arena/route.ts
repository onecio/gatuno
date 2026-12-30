import { env } from 'cloudflare:workers'
import { serve } from '../../../arena/server.mjs'

export const dynamic = 'force-dynamic'
export async function POST(request: Request) {
  return serve(request,env.DB)
}
