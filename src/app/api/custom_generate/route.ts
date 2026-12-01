import { NextResponse, NextRequest } from "next/server";
import { cookies } from 'next/headers';
import { DEFAULT_MODEL, sunoApi } from "@/lib/SunoApi";
import { requireApiAuth } from "@/lib/auth";
import { getCorsHeaders } from "@/lib/utils";

export const maxDuration = 60; // allow longer timeout for wait_audio == true
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireApiAuth(req);
  if (denied) return denied;
  const cors = getCorsHeaders(req);

  try {
    const body = await req.json();
    const { prompt, tags, title, make_instrumental, model, wait_audio, negative_tags } = body;
    const audioInfo = await (await sunoApi((await cookies()).toString())).custom_generate(
      prompt, tags, title,
      Boolean(make_instrumental),
      model || DEFAULT_MODEL,
      Boolean(wait_audio),
      negative_tags
    );
    return new NextResponse(JSON.stringify(audioInfo), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...cors
      }
    });
  } catch (error: any) {
    console.error('Error generating custom audio:', error?.message || error);
    const status = error?.response?.status || 500;
    const message = status === 402 ? 'Payment required' : (error?.response ? 'Upstream API error' : 'Internal server error');
    return new NextResponse(JSON.stringify({ error: message }), {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...cors
      }
    });
  }
}

export async function OPTIONS(request: NextRequest) {
  return new Response(null, {
    status: 200,
    headers: getCorsHeaders(request)
  });
}
