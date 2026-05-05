"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useState } from "react";

type CurrentTokenResponse = {
  token: string;
  expires_at: string;
  attendanceCount: number;
  checkInUrl: string;
};

type LoadState = "loading" | "ready" | "error";

function getSecondsLeft(expiresAt?: string) {
  if (!expiresAt) {
    return 0;
  }

  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

export default function AdminCheckin() {
  const [state, setState] = useState<LoadState>("loading");
  const [data, setData] = useState<CurrentTokenResponse | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  const loadCurrentToken = useCallback(async () => {
    try {
      const response = await fetch("/api/current-token", { cache: "no-store" });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? "Falha ao carregar token.");
      }

      setData(result as CurrentTokenResponse);
      setSecondsLeft(getSecondsLeft(result.expires_at));
      setState("ready");
      setError("");
    } catch (currentError) {
      setState("error");
      setError(
        currentError instanceof Error
          ? currentError.message
          : "Falha ao carregar token.",
      );
    }
  }, []);

  useEffect(() => {
    loadCurrentToken();
    const pollingId = window.setInterval(loadCurrentToken, 4000);

    return () => window.clearInterval(pollingId);
  }, [loadCurrentToken]);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setSecondsLeft(getSecondsLeft(data?.expires_at));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [data?.expires_at]);

  useEffect(() => {
    if (!data?.checkInUrl) {
      return;
    }

    QRCode.toDataURL(data.checkInUrl, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 320,
    })
      .then(setQrCode)
      .catch(() => setError("Falha ao gerar QR Code."));
  }, [data?.checkInUrl]);

  const expiresAt = useMemo(() => {
    if (!data?.expires_at) {
      return "--";
    }

    return new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(data.expires_at));
  }, [data?.expires_at]);

  return (
    <main className="page-shell admin-shell">
      <section className="admin-grid">
        <div className="panel qr-panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Evento acadêmico</p>
              <h1>Check-in</h1>
            </div>
            <a className="button secondary-button" href="/api/attendances/export">
              Baixar CSV
            </a>
          </div>

          <div className="qr-frame" aria-live="polite">
            {qrCode ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrCode} alt="QR Code atual para registrar presença" />
            ) : (
              <span>{state === "loading" ? "Carregando" : "Sem QR Code"}</span>
            )}
          </div>

          {error ? <p className="feedback error">{error}</p> : null}
        </div>

        <aside className="panel metrics-panel">
          <div className="metric">
            <span>Token atual</span>
            <strong>{data?.token ?? "--"}</strong>
          </div>

          <div className="metric-row">
            <div className="metric compact">
              <span>Expira em</span>
              <strong>{secondsLeft}s</strong>
            </div>
            <div className="metric compact">
              <span>Até</span>
              <strong>{expiresAt}</strong>
            </div>
          </div>

          <div className="metric attendance-count">
            <span>Presenças</span>
            <strong>{data?.attendanceCount ?? 0}</strong>
          </div>

          <div className="url-box">
            <span>URL</span>
            <code>{data?.checkInUrl ?? "--"}</code>
          </div>
        </aside>
      </section>
    </main>
  );
}
