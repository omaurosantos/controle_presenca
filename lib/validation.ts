export type AttendanceInput = {
  token: string;
  name: string;
  email: string;
  student_id: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeAttendanceInput(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return {
      ok: false as const,
      message: "Envie token, nome, e-mail e matrícula.",
    };
  }

  const record = payload as Record<string, unknown>;
  const input: AttendanceInput = {
    token: String(record.token ?? "").trim(),
    name: String(record.name ?? "").trim(),
    email: String(record.email ?? "").trim().toLowerCase(),
    student_id: String(record.student_id ?? "").trim(),
  };

  if (!input.token || !input.name || !input.email || !input.student_id) {
    return {
      ok: false as const,
      message: "Preencha token, nome, e-mail e matrícula.",
    };
  }

  if (!EMAIL_PATTERN.test(input.email)) {
    return {
      ok: false as const,
      message: "Informe um e-mail válido.",
    };
  }

  return {
    ok: true as const,
    input,
  };
}
