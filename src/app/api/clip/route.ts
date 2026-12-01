import { NextResponse, NextRequest } from "next/server";
import { sunoApi } from "@/lib/SunoApi";
import { assertSafeId, requireApiAuth } from "@/lib/auth";
import { getCorsHeaders } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireApiAuth(req);
  if (denied) return denied;
  const cors = getCorsHeaders(req);

  try {
    const url = new URL(req.url);
    const clipId = url.searchParams.get('id');
    if (clipId == null) {
      return new NextResponse(JSON.stringify({ error: 'Missing parameter id' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }
    let safeClipId: string;
    try {
      safeClipId = assertSafeId(clipId, 'id');
    } catch {
      return new NextResponse(JSON.stringify({ error: 'Invalid parameter id' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }

    const audioInfo = await (await sunoApi()).getClip(safeClipId);

    return new NextResponse(JSON.stringify(audioInfo), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...cors }
    });
  } catch (error) {
    console.error('Error fetching audio:', error);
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
