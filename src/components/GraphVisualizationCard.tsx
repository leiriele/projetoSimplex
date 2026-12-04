import React, { useState } from "react";
import type { Individual } from "@/components/geneticAssignment";

type GraphVisualizationCardProps = {
  ilpResult: Individual | null;
};

export default function GraphVisualizationCard({ ilpResult }: GraphVisualizationCardProps) {
  const [chartOpen, setChartOpen] = useState(true);
  const bars = ilpResult
    ? ilpResult.genes.map((value, index) => ({
        label: `x${index + 1}`,
        value,
      }))
    : [];

  const max = Math.max(1, ...bars.map((bar) => Math.abs(bar.value)));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 text-[1.05rem] font-semibold text-slate-900">Visualizacao Grafica</div>

      {bars.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Execute o algoritmo para visualizar a solucao.
        </div>
      )}

      {bars.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            Maximizacao com valor objetivo {ilpResult?.fitness.toFixed(2)}
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <button
              className="flex w-full items-center justify-between text-left"
              onClick={() => setChartOpen((current) => !current)}
              type="button"
              aria-expanded={chartOpen}
            >
              <div className="text-sm font-semibold text-slate-900">Grafico da solucao</div>
              <span className="text-sm font-semibold text-slate-700">{chartOpen ? "Recolher grafico" : "Expandir grafico"}</span>
            </button>

            {chartOpen && (
              <div className="mt-4 flex h-72 items-end gap-3 overflow-x-auto">
                {bars.map((bar) => {
                  const height = Math.max(8, (Math.abs(bar.value) / max) * 220);

                  return (
                    <div key={bar.label} className="flex min-w-12 flex-1 flex-col items-center justify-end gap-2">
                      <div className="text-xs font-medium text-slate-600">{bar.value}</div>
                      <div
                        className="w-full rounded-t bg-blue-500"
                        style={{ height: `${height}px` }}
                        aria-label={`${bar.label}: ${bar.value}`}
                      />
                      <div className="text-xs text-slate-500">{bar.label}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
