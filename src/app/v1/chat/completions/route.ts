import { NextResponse, NextRequest } from "next/server";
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

    let userMessage = null;
    const { messages } = body;
    if (Array.isArray(messages)) {
      for (const message of messages) {
        if (message && message.role === 'user') {
          userMessage = message;
        }
      }
    }

    if (!userMessage || typeof userMessage.content !== 'string') {
      return new NextResponse(JSON.stringify({ error: 'Prompt message is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }

    const audioInfo = await (await sunoApi()).generate(userMessage.content, true, DEFAULT_MODEL, true);

    const audio = audioInfo[0];
    const data = `## Song Title: ${audio.title}\n![Song Cover](${audio.image_url})\n### Lyrics:\n${audio.lyric}\n### Listen to the song: ${audio.audio_url}`;

    return new NextResponse(data, {
      status: 200,
      headers: { 'Content-Type': 'text/markdown; charset=utf-8', ...cors }
    });
  } catch (error: any) {
    console.error('Error generating audio:', error?.response?.data || error?.message || error);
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
