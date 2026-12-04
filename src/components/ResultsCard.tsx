import React from "react";
import type { ILPProblem, Individual } from "@/components/geneticAssignment";

type ResultsCardProps = {
  ilpResult: Individual | null;
  ilpLogs: string[];
  problem: ILPProblem | null;
  maxValues: number[] | null;
};

function formatLinearExpression(coefficients: number[]) {
  return coefficients.map((coefficient, index) => `${coefficient}*x${index + 1}`).join(" + ");
}

export default function ResultsCard({ ilpResult, ilpLogs, problem, maxValues }: ResultsCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 text-[1.05rem] font-semibold text-slate-900">Resultados</div>

      {!ilpResult && ilpLogs.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Os resultados serao exibidos aqui apos a execucao.
        </div>
      )}

      <div className="space-y-4">
        {ilpResult && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-lg font-semibold text-slate-900">Melhor solucao encontrada</div>
            <div className="mt-2 text-sm text-slate-700">Objetivo: {ilpResult.fitness.toFixed(2)}</div>
            <div className="mt-3 break-words text-sm text-slate-700">x = [{ilpResult.genes.join(", ")}]</div>
          </div>
        )}

        {problem && ilpResult && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-lg font-semibold text-slate-900">Detalhes do calculo</div>

            <div className="mt-4">
              <div className="font-medium text-slate-900">Funcao objetivo</div>
              <div className="mt-1 text-sm text-slate-700">Z = {formatLinearExpression(problem.objective)}</div>
            </div>

            <div className="mt-4">
              <div className="font-medium text-slate-900">Restricoes</div>
              <div className="mt-2 space-y-2 text-sm text-slate-700">
                {problem.constraints.map((constraint, index) => (
                  <div key={index}>
                    R{index + 1}: {formatLinearExpression(constraint.coefficients)} {constraint.sense} {constraint.rhs}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl bg-white p-4 text-sm text-slate-700">
                <div className="font-medium text-slate-900">Fitness</div>
                <div className="mt-2">
                  Fitness = Z. Apenas solucoes viaveis entram na populacao: filhos inviaveis do crossover sao
                  substituidos por um novo individuo GRASP e mutacoes inviaveis sao descartadas.
                </div>
              </div>

              {maxValues && (
                <div className="rounded-xl bg-white p-4 text-sm text-slate-700">
                  <div className="font-medium text-slate-900">Limites das variaveis</div>
                  <div className="mt-2 break-words">
                    {maxValues.map((value, index) => `0 <= x${index + 1} <= ${value}`).join(", ")}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {ilpLogs.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-slate-100">
            <div className="font-semibold">Log</div>
            <pre className="mt-3 whitespace-pre-wrap break-words text-sm">{ilpLogs.join("\n")}</pre>
          </div>
        )}
      </div>
    </section>
  );
}
