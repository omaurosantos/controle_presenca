import { type NextRequest } from "next/server";

import { jsonResponse } from "@/lib/http";
import { createSupabaseAdminClient, isSupabaseConfigError } from "@/lib/supabase";
import { generateToken, getTokenExpiration } from "@/lib/tokens";

export const dynamic = "force-dynamic";

type CurrentTokenRow = {
  token: string;
  expires_at: string;
};

function buildCheckInUrl(request: NextRequest, token: string) {
  const url = new URL("/presenca", request.nextUrl.origin);
  url.searchParams.set("token", token);
  return url.toString();
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createSupabaseAdminClient();

    const { data: tokenRows, error: tokenError } = await supabase.rpc(
      "get_or_create_current_token",
      {
        p_token: generateToken(),
        p_expires_at: getTokenExpiration(),
      },
    );

    if (tokenError) {
      return jsonResponse(
        {
          error:
            "Não foi possível obter o token atual. Execute database/schema.sql no Supabase.",
          details: tokenError.message,
        },
        { status: 500 },
      );
    }

    const currentToken = Array.isArray(tokenRows)
      ? (tokenRows[0] as CurrentTokenRow | undefined)
      : (tokenRows as CurrentTokenRow | null);

    if (!currentToken) {
      return jsonResponse(
        { error: "Não foi possível criar um token atual." },
        { status: 500 },
      );
    }

    const { count, error: countError } = await supabase
      .from("attendances")
      .select("id", { count: "exact", head: true });

    if (countError) {
      return jsonResponse(
        {
          error: "Não foi possível contar as presenças.",
          details: countError.message,
        },
        { status: 500 },
      );
    }

    return jsonResponse({
      token: currentToken.token,
      expires_at: currentToken.expires_at,
      attendanceCount: count ?? 0,
      checkInUrl: buildCheckInUrl(request, currentToken.token),
    });
  } catch (error) {
    if (isSupabaseConfigError(error)) {
      return jsonResponse(
        { error: error instanceof Error ? error.message : "Configuração inválida." },
        { status: 500 },
      );
    }

    return jsonResponse(
      { error: "Erro inesperado ao obter o token atual." },
      { status: 500 },
    );
  }
}
