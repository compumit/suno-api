import { NextResponse, NextRequest } from "next/server";
import { cookies } from 'next/headers';
import { sunoApi } from "@/lib/SunoApi";
import { requireApiAuth } from "@/lib/auth";
import { getCorsHeaders } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireApiAuth(req);
  if (denied) return denied;
  const cors = getCorsHeaders(req);

  try {
    const body = await req.json();
    const { prompt } = body;

    const lyrics = await (await sunoApi((await cookies()).toString())).generateLyrics(prompt);

    return new NextResponse(JSON.stringify(lyrics), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...cors }
    });
  } catch (error: any) {
    console.error('Error generating lyrics:', error?.message || error);
    if (error?.response) {
      return new NextResponse(JSON.stringify({ error: error.response.status === 402 ? 'Payment required' : 'Upstream API error' }), {
        status: error.response.status || 502,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    } else if (error?.request) {
      return new NextResponse(JSON.stringify({ error: 'Upstream network error' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }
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
