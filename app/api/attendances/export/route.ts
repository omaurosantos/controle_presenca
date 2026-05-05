import { createSupabaseAdminClient, isSupabaseConfigError } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type AttendanceExportRow = {
  name: string;
  email: string;
  student_id: string;
  token: string;
  created_at: string;
};

function escapeCsvCell(value: string) {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

function toCsv(rows: AttendanceExportRow[]) {
  const header = ["Nome", "E-mail", "Matrícula", "Token", "Registrado em"];
  const lines = rows.map((row) =>
    [
      row.name,
      row.email,
      row.student_id,
      row.token,
      new Date(row.created_at).toISOString(),
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  return [header.map(escapeCsvCell).join(","), ...lines].join("\n");
}

export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("attendances")
      .select("name,email,student_id,token,created_at")
      .order("created_at", { ascending: true });

    if (error) {
      return Response.json(
        { error: "Não foi possível exportar as presenças.", details: error.message },
        { status: 500 },
      );
    }

    const csv = toCsv((data ?? []) as AttendanceExportRow[]);
    const date = new Date().toISOString().slice(0, 10);

    return new Response(csv, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="presencas-${date}.csv"`,
        "Content-Type": "text/csv; charset=utf-8",
      },
    });
  } catch (error) {
    const message = isSupabaseConfigError(error)
      ? error instanceof Error
        ? error.message
        : "Configuração inválida."
      : "Erro inesperado ao exportar presenças.";

    return Response.json({ error: message }, { status: 500 });
  }
}
