import { NextResponse, NextRequest } from "next/server";
import { cookies } from 'next/headers';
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
    const song_id = url.searchParams.get('song_id');

    if (!song_id) {
      return new NextResponse(JSON.stringify({ error: 'Song ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }
    let safeSongId: string;
    try {
      safeSongId = assertSafeId(song_id, 'song_id');
    } catch {
      return new NextResponse(JSON.stringify({ error: 'Invalid song_id' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }

    const lyricAlignment = await (await sunoApi((await cookies()).toString())).getLyricAlignment(safeSongId);

    return new NextResponse(JSON.stringify(lyricAlignment), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...cors }
    });
  } catch (error) {
    console.error('Error fetching lyric alignment:', error);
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
