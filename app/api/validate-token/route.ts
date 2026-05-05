import { jsonResponse } from "@/lib/http";
import { createSupabaseAdminClient, isSupabaseConfigError } from "@/lib/supabase";
import { generateToken, getTokenExpiration } from "@/lib/tokens";
import { normalizeAttendanceInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RegisterAttendanceResult = {
  success: boolean;
  code: string;
  message: string;
  attendance_id?: string;
  next_token?: string;
  next_expires_at?: string;
};

const STATUS_BY_CODE: Record<string, number> = {
  bad_request: 400,
  already_registered: 409,
  token_not_found: 404,
  token_used: 409,
  token_expired: 410,
};

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Envie um JSON válido." }, { status: 400 });
  }

  const normalized = normalizeAttendanceInput(payload);

  if (!normalized.ok) {
    return jsonResponse({ error: normalized.message }, { status: 400 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const nextToken = generateToken();
    const nextExpiresAt = getTokenExpiration();

    // The RPC runs inside PostgreSQL as one transaction, so a token cannot be
    // consumed without the attendance insert succeeding too.
    const { data, error } = await supabase.rpc("register_attendance", {
      p_token: normalized.input.token,
      p_name: normalized.input.name,
      p_email: normalized.input.email,
      p_student_id: normalized.input.student_id,
      p_next_token: nextToken,
      p_next_expires_at: nextExpiresAt,
    });

    if (error) {
      return jsonResponse(
        {
          error:
            "Não foi possível validar a presença. Execute database/schema.sql no Supabase.",
          details: error.message,
        },
        { status: 500 },
      );
    }

    const result = data as RegisterAttendanceResult | null;

    if (!result) {
      return jsonResponse(
        { error: "Resposta inválida ao registrar presença." },
        { status: 500 },
      );
    }

    if (!result.success) {
      return jsonResponse(
        {
          success: false,
          code: result.code,
          error: result.message,
        },
        { status: STATUS_BY_CODE[result.code] ?? 400 },
      );
    }

    return jsonResponse({
      success: true,
      message: result.message,
      attendanceId: result.attendance_id,
      nextToken: result.next_token,
      nextExpiresAt: result.next_expires_at,
    });
  } catch (error) {
    if (isSupabaseConfigError(error)) {
      return jsonResponse(
        { error: error instanceof Error ? error.message : "Configuração inválida." },
        { status: 500 },
      );
    }

    return jsonResponse(
      { error: "Erro inesperado ao registrar presença." },
      { status: 500 },
    );
  }
}
