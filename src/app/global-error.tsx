"use client";

type GlobalErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalErrorPage({ error, reset }: GlobalErrorPageProps) {
  return (
    <html lang="pt-BR">
      <body className="bg-slate-50">
        <div className="flex min-h-screen items-center justify-center px-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Erro fatal</h2>
            <p className="mt-2 text-sm text-slate-600">
              {error.message || "Ocorreu um erro inesperado na aplicacao."}
            </p>
            <button
              className="mt-4 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              onClick={reset}
              type="button"
            >
              Recarregar
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
