import { NextResponse, NextRequest } from "next/server";
import { cookies } from 'next/headers';
import { sunoApi } from "@/lib/SunoApi";
import { requireApiAuth } from "@/lib/auth";
import { getCorsHeaders } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireApiAuth(req);
  if (denied) return denied;
  const cors = getCorsHeaders(req);

  try {
    const limit = await (await sunoApi((await cookies()).toString())).get_credits();

    return new NextResponse(JSON.stringify(limit), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...cors }
    });
  } catch (error) {
    console.error('Error fetching limit:', error);
    return new NextResponse(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...cors }
    });
  }
}

export async function OPTIONS(request: NextRequest) {
  return new Response(null, {
    status: 200,
    headers: getCorsHeaders(request)
  });
}
