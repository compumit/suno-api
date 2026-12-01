import { NextResponse, NextRequest } from "next/server";
import { cookies } from 'next/headers';
import { sunoApi } from "@/lib/SunoApi";
import { assertSafeId, requireApiAuth } from "@/lib/auth";
import { getCorsHeaders } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireApiAuth(req);
  if (denied) return denied;
  const cors = getCorsHeaders(req);

  try {
    const body = await req.json();
    const { audio_id } = body;

    if (!audio_id) {
      return new NextResponse(JSON.stringify({ error: 'Audio ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }
    let safeAudioId: string;
    try {
      safeAudioId = assertSafeId(audio_id, 'audio_id');
    } catch {
      return new NextResponse(JSON.stringify({ error: 'Invalid audio_id' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }

    const audioInfo = await (await sunoApi((await cookies()).toString()))
      .generateStems(safeAudioId);

    return new NextResponse(JSON.stringify(audioInfo), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...cors }
    });
  } catch (error: any) {
    console.error('Error generating stems:', error?.message || error);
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
