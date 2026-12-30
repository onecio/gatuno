import { env } from "cloudflare:workers";
import { handle } from "../../../game/server.mjs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try { return await handle(request, env.DB) }
  catch { return Response.json({error:"O ranking está indisponível. Tente novamente."},{status:503,headers:{"Cache-Control":"no-store"}}) }
}
export const POST = GET;
