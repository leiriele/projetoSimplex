"use client";

import { ChangeEvent, useRef, useState } from "react";
import GeneticAlgorithm from "@/components/GeneticAlgorithm";
import UploadCard from "@/components/UploadCard";
import DataPreviewCard from "@/components/DataPreviewCard";
import { parseFileContent } from "@/utils/fileParser";
import { exportElementAsPdf } from "@/utils/exportPdf";
import type { ConstraintSense, ILPProblem } from "@/components/geneticAssignment";

function createStringRow(size: number) {
  return Array.from({ length: size }, () => "");
}

function parseRequiredNumber(value: string) {
  if (value.trim() === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export default function Home() {
  const [variables, setVariables] = useState("");
  const [constraints, setConstraints] = useState("");
  const [objectiveCoefficients, setObjectiveCoefficients] = useState<string[]>([]);
  const [constraintCoefficients, setConstraintCoefficients] = useState<string[][]>([]);
  const [constraintSenses, setConstraintSenses] = useState<ConstraintSense[]>([]);
  const [constraintRhs, setConstraintRhs] = useState<string[]>([]);
  const [manualFormGenerated, setManualFormGenerated] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [parsedProblem, setParsedProblem] = useState<ILPProblem | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [hasAlgorithmResults, setHasAlgorithmResults] = useState(false);
  const reportRef = useRef<HTMLDivElement | null>(null);

  function resetLoadedProblem() {
    setSubmitted(false);
    setParsedProblem(null);
    setHasAlgorithmResults(false);
  }

  function handleSubmit() {
    resetLoadedProblem();
    setManualError(null);

    if (!file) {
      setManualError("Selecione um arquivo CSV ou TXT.");
      return;
    }

    const reader = new FileReader();

    reader.onload = (event: ProgressEvent<FileReader>) => {
      if (!event.target || typeof event.target.result !== "string") {
        setManualError("Erro ao ler o arquivo como texto.");
        return;
      }

      let problem: ILPProblem;
      try {
        problem = parseFileContent(event.target.result) as ILPProblem;
      } catch (error: unknown) {
        setManualError(error instanceof Error ? error.message : "Nao foi possivel processar o arquivo.");
        return;
      }

      setVariables(String(problem.n));
      setConstraints(String(problem.m));
      setParsedProblem(problem);
      setSubmitted(true);
    };

    reader.onerror = () => {
      setManualError("Erro ao ler o arquivo.");
    };

    reader.readAsText(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setManualError(null);
  }

  function handleGenerateManualForm() {
    resetLoadedProblem();
    setManualError(null);

    const variableCount = Number(variables);
    const constraintCount = Number(constraints);

    if (!Number.isInteger(variableCount) || variableCount <= 0) {
      setManualError("Informe uma quantidade de variaveis maior que zero.");
      return;
    }

    if (!Number.isInteger(constraintCount) || constraintCount <= 0) {
      setManualError("Informe uma quantidade de restricoes maior que zero.");
      return;
    }

    setObjectiveCoefficients(createStringRow(variableCount));
    setConstraintCoefficients(Array.from({ length: constraintCount }, () => createStringRow(variableCount)));
    setConstraintSenses(Array.from({ length: constraintCount }, () => "<="));
    setConstraintRhs(createStringRow(constraintCount));
    setManualFormGenerated(true);
  }

  function updateObjectiveCoefficient(index: number, value: string) {
    setObjectiveCoefficients((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
  }

  function updateConstraintCoefficient(row: number, column: number, value: string) {
    setConstraintCoefficients((current) =>
      current.map((coefficients, rowIndex) =>
        rowIndex === row
          ? coefficients.map((item, columnIndex) => (columnIndex === column ? value : item))
          : coefficients
      )
    );
  }

  function updateConstraintSense(index: number, value: ConstraintSense) {
    setConstraintSenses((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
  }

  function updateConstraintRhs(index: number, value: string) {
    setConstraintRhs((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
  }

  // Mudar n ou m invalida o formulario gerado: exige "Gerar formulario" de novo.
  function handleVariablesChange(value: string) {
    setVariables(value);
    setManualFormGenerated(false);
  }

  function handleConstraintsChange(value: string) {
    setConstraints(value);
    setManualFormGenerated(false);
  }

  function handleBuildManualProblem() {
    resetLoadedProblem();
    setManualError(null);

    if (!manualFormGenerated) {
      setManualError("Gere o formulario novamente antes de montar o problema.");
      return;
    }

    // n e m sempre vem do formulario gerado, nunca dos campos editaveis.
    const variableCount = objectiveCoefficients.length;
    const constraintCount = constraintCoefficients.length;

    const objective = objectiveCoefficients.map(parseRequiredNumber);
    if (objective.some((value) => value === null)) {
      setManualError("Preencha todos os coeficientes da funcao objetivo.");
      return;
    }

    const parsedConstraints = constraintCoefficients.map((row) => row.map(parseRequiredNumber));
    if (parsedConstraints.some((row) => row.some((value) => value === null))) {
      setManualError("Preencha todos os coeficientes das restricoes.");
      return;
    }

    const rhsValues = constraintRhs.map(parseRequiredNumber);
    if (rhsValues.some((value) => value === null)) {
      setManualError("Preencha o termo independente de todas as restricoes.");
      return;
    }

    setParsedProblem({
      type: "ilp",
      n: variableCount,
      m: constraintCount,
      objective: objective as number[],
      constraints: parsedConstraints.map((coefficients, index) => ({
        coefficients: coefficients as number[],
        sense: constraintSenses[index],
        rhs: rhsValues[index] as number,
      })),
    });
    setSubmitted(true);
  }

  function handleExportPdf() {
    if (!reportRef.current) {
      return;
    }

    exportElementAsPdf(reportRef.current, "relatorio-ga-ilp");
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <main className="mx-auto w-full max-w-6xl">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Otimizacao de Problemas de Programacao Linear Inteira
          </h1>
          <p className="mt-3 text-base text-slate-600 sm:text-lg">Maximizacao com upload, analise e visualizacao</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <UploadCard
            file={file}
            variables={variables}
            constraints={constraints}
            objectiveCoefficients={objectiveCoefficients}
            constraintCoefficients={constraintCoefficients}
            constraintSenses={constraintSenses}
            constraintRhs={constraintRhs}
            manualFormGenerated={manualFormGenerated}
            manualError={manualError}
            onFileChange={handleFileChange}
            onSubmitFile={handleSubmit}
            onVariablesChange={handleVariablesChange}
            onConstraintsChange={handleConstraintsChange}
            onGenerateManualForm={handleGenerateManualForm}
            onObjectiveCoefficientChange={updateObjectiveCoefficient}
            onConstraintCoefficientChange={updateConstraintCoefficient}
            onConstraintSenseChange={updateConstraintSense}
            onConstraintRhsChange={updateConstraintRhs}
            onBuildManualProblem={handleBuildManualProblem}
          />

          <DataPreviewCard parsedProblem={parsedProblem} />
        </div>

        {submitted && parsedProblem && (
          <div className="mt-6 space-y-4">
            <div ref={reportRef} className="space-y-6">
              <GeneticAlgorithm problem={parsedProblem} onExecutionStateChange={setHasAlgorithmResults} />
            </div>

            {hasAlgorithmResults && (
              <div className="no-print flex justify-end">
                <button
                  className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                  onClick={handleExportPdf}
                  type="button"
                >
                  Exportar PDF
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
