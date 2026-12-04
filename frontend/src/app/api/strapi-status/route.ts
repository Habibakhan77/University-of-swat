import { connection } from "next/server";
import { isStrapiAvailable } from "@/lib/strapi/client";

/**
 * GET /api/strapi-status → { available: boolean }. Asked only by the 404 page once it is on screen,
 * so it can say "this page couldn't be loaded" while Strapi is down. Never cached.
 */
export async function GET() {
  await connection();
  return Response.json({ available: await isStrapiAvailable() }, { headers: { "Cache-Control": "no-store" } });
}
