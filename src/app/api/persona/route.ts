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
    const personaId = url.searchParams.get('id');
    const page = url.searchParams.get('page');

    if (personaId == null) {
      return new NextResponse(JSON.stringify({ error: 'Missing parameter id' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }
    let safePersonaId: string;
    try {
      safePersonaId = assertSafeId(personaId, 'id');
    } catch {
      return new NextResponse(JSON.stringify({ error: 'Invalid parameter id' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...cors }
      });
    }

    const parsedPage = page ? Number.parseInt(page, 10) : 1;
    const pageNumber = Number.isInteger(parsedPage) && parsedPage >= 1 && parsedPage <= 10000 ? parsedPage : 1;
    const personaInfo = await (await sunoApi()).getPersonaPaginated(safePersonaId, pageNumber);

    return new NextResponse(JSON.stringify(personaInfo), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...cors }
    });
  } catch (error) {
    console.error('Error fetching persona:', error);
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
