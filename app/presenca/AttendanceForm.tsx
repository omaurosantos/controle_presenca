"use client";

import { FormEvent, useState } from "react";

type SubmitState = "idle" | "submitting" | "success" | "error";

type AttendanceFormProps = {
  initialToken: string;
};

export default function AttendanceForm({ initialToken }: AttendanceFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [status, setStatus] = useState<SubmitState>("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/validate-token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: initialToken,
          name,
          email,
          student_id: studentId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Não foi possível confirmar presença.");
      }

      setStatus("success");
      setMessage(result.message ?? "Presença confirmada com sucesso.");
    } catch (submitError) {
      setStatus("error");
      setMessage(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível confirmar presença.",
      );
    }
  }

  const hasToken = Boolean(initialToken);
  const canSubmit = hasToken && status !== "submitting" && status !== "success";

  return (
    <main className="page-shell attendance-shell">
      <section className="panel form-panel">
        <div className="form-header">
          <p className="eyebrow">Registro de presença</p>
          <h1>Confirmar presença</h1>
          <code>{hasToken ? initialToken : "Token ausente"}</code>
        </div>

        {!hasToken ? (
          <p className="feedback error">Escaneie o QR Code atual para continuar.</p>
        ) : null}

        <form onSubmit={handleSubmit} className="attendance-form">
          <label>
            Nome
            <input
              autoComplete="name"
              disabled={!canSubmit}
              maxLength={120}
              name="name"
              onChange={(event) => setName(event.target.value)}
              required
              type="text"
              value={name}
            />
          </label>

          <label>
            E-mail
            <input
              autoComplete="email"
              disabled={!canSubmit}
              maxLength={160}
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>

          <label>
            Matrícula
            <input
              autoComplete="off"
              disabled={!canSubmit}
              maxLength={80}
              name="student_id"
              onChange={(event) => setStudentId(event.target.value)}
              required
              type="text"
              value={studentId}
            />
          </label>

          <button className="button primary-button" disabled={!canSubmit} type="submit">
            {status === "submitting" ? "Confirmando" : "Confirmar presença"}
          </button>
        </form>

        {message ? (
          <p
            className={`feedback ${status === "success" ? "success" : "error"}`}
            role="status"
          >
            {message}
          </p>
        ) : null}
      </section>
    </main>
  );
}
