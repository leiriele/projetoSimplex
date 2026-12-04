import React, { useState } from "react";
import { computeMaxValues, type ILPProblem } from "@/components/geneticAssignment";

type DataPreviewCardProps = {
  parsedProblem: ILPProblem | null;
};

function formatExpression(coefficients: number[]) {
  return coefficients.map((coefficient, index) => `${coefficient}*x${index + 1}`).join(" + ");
}

export default function DataPreviewCard({ parsedProblem }: DataPreviewCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  let maxValues: number[] | null = null;
  let boundsError: string | null = null;
  if (parsedProblem) {
    try {
      maxValues = computeMaxValues(parsedProblem);
    } catch (error: unknown) {
      boundsError = error instanceof Error ? error.message : String(error);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 text-[1.05rem] font-semibold text-slate-900">Resumo dos Dados</div>

      {!parsedProblem && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Carregue um arquivo ou monte um problema manualmente.
        </div>
      )}

      {parsedProblem && (
        <div className="space-y-4">
          <div className="text-sm text-slate-700">
            <span className="font-semibold">Objetivo:</span> max z = {formatExpression(parsedProblem.objective)}
          </div>
          <div className="text-sm text-slate-700">
            <span className="font-semibold">Variaveis:</span> {parsedProblem.n}
          </div>
          <div className="text-sm text-slate-700">
            <span className="font-semibold">Restricoes:</span> {parsedProblem.m}
          </div>

          {maxValues && (
            <div className="break-words text-sm text-slate-700">
              <span className="font-semibold">Limites:</span>{" "}
              {maxValues.map((value, index) => `0 <= x${index + 1} <= ${value}`).join(", ")}
            </div>
          )}

          {boundsError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {boundsError}
            </div>
          )}

          <button
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
            onClick={() => setDetailsOpen((current) => !current)}
            type="button"
            aria-expanded={detailsOpen}
          >
            <span>{detailsOpen ? "Recolher estrutura" : "Ver estrutura completa"}</span>
            <span className="text-lg leading-none text-slate-500">{detailsOpen ? "-" : "+"}</span>
          </button>
        </div>
      )}

      {detailsOpen && parsedProblem && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="max-h-80 space-y-2 overflow-auto text-sm text-slate-700">
            {parsedProblem.constraints.map((constraint, index) => (
              <div key={index}>
                R{index + 1}: {formatExpression(constraint.coefficients)} {constraint.sense} {constraint.rhs}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
