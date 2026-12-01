import { NextResponse, NextRequest } from "next/server";
import { cookies } from 'next/headers';
import { DEFAULT_MODEL, sunoApi } from "@/lib/SunoApi";
import { requireApiAuth } from "@/lib/auth";
import { getCorsHeaders } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireApiAuth(req);
  if (denied) return denied;
  const cors = getCorsHeaders(req);

  try {
    const body = await req.json();
    const { prompt, make_instrumental, model, wait_audio } = body;

    const audioInfo = await (await sunoApi((await cookies()).toString())).generate(
      prompt,
      Boolean(make_instrumental),
      model || DEFAULT_MODEL,
      Boolean(wait_audio)
    );

    return new NextResponse(JSON.stringify(audioInfo), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...cors
      }
    });
  } catch (error: any) {
    console.error('Error generating audio:', error?.message || error);

    if (error?.response) {
      if (error.response.status === 402) {
        return new NextResponse(JSON.stringify({ error: 'Payment required' }), {
          status: 402,
          headers: { 'Content-Type': 'application/json', ...cors }
        });
      }
      return new NextResponse(JSON.stringify({ error: 'Upstream API error' }), {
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
