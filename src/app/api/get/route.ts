import { NextResponse, NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { sunoApi } from '@/lib/SunoApi';
import { assertSafeId, requireApiAuth } from '@/lib/auth';
import { getCorsHeaders } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = requireApiAuth(req);
  if (denied) return denied;
  const cors = getCorsHeaders(req);

  try {
    const url = new URL(req.url);
    const songIds = url.searchParams.get('ids');
    const page = url.searchParams.get('page');
    const cookie = (await cookies()).toString();

    let audioInfo = [];
    if (songIds && songIds.length > 0) {
      let idsArray: string[];
      try {
        idsArray = songIds.split(',').map((id) => assertSafeId(id, 'id'));
      } catch {
        return new NextResponse(JSON.stringify({ error: 'Invalid ids parameter' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...cors }
        });
      }
      audioInfo = await (await sunoApi(cookie)).get(idsArray, page);
    } else {
      audioInfo = await (await sunoApi(cookie)).get(undefined, page);
    }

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
