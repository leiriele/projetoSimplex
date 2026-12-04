import React, { useEffect, useState } from "react";
import {
  DEFAULT_CONFIG,
  GAConfig,
  ILPProblem,
  Individual,
  computeMaxValues,
  geneticAlgorithm,
} from "./geneticAssignment";
import GAParametersCard, { EditableGAParameterKey } from "./GAParametersCard";
import ValidationCard from "./ValidationCard";
import ResultsCard from "./ResultsCard";
import OptimizationProcessCard from "./OptimizationProcessCard";
import GraphVisualizationCard from "./GraphVisualizationCard";

interface GeneticAlgorithmProps {
  problem: ILPProblem;
  onExecutionStateChange?: (hasResults: boolean) => void;
}

type GAOptionErrors = Partial<Record<EditableGAParameterKey, string>>;

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function waitForNextPaint() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

function validateGAOptions(options: GAConfig) {
  const errors: GAOptionErrors = {};

  if (!Number.isInteger(options.populationSize) || options.populationSize < 2) {
    errors.populationSize = "Informe um inteiro maior ou igual a 2.";
  } else if (options.populationSize < options.tournamentSize) {
    errors.populationSize = `Informe um valor maior ou igual ao torneio (${options.tournamentSize}).`;
  }

  if (!Number.isInteger(options.generations) || options.generations <= 0) {
    errors.generations = "Informe um inteiro maior que 0.";
  }

  if (options.mutationRate < 0 || options.mutationRate > 1) {
    errors.mutationRate = "Use um valor entre 0 e 1.";
  }

  return errors;
}

const GeneticAlgorithm: React.FC<GeneticAlgorithmProps> = ({ problem, onExecutionStateChange }) => {
  const [ilpResult, setIlpResult] = useState<Individual | null>(null);
  const [ilpLogs, setIlpLogs] = useState<string[]>([]);
  const [maxValues, setMaxValues] = useState<number[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [processingTime, setProcessingTime] = useState<number | null>(null);
  const [options, setOptions] = useState<GAConfig>(DEFAULT_CONFIG);
  const [optionErrors, setOptionErrors] = useState<GAOptionErrors>({});

  useEffect(() => {
    onExecutionStateChange?.(ilpResult !== null);
  }, [ilpResult, onExecutionStateChange]);

  const handleOptionChange = (key: EditableGAParameterKey, value: number) => {
    setOptions((current) => {
      const next = { ...current, [key]: value };
      setOptionErrors(validateGAOptions(next));
      return next;
    });
  };

  const handleRestoreDefaults = () => {
    setOptions(DEFAULT_CONFIG);
    setOptionErrors({});
  };

  const handleRunAlgorithm = async () => {
    setError(null);
    setIlpResult(null);
    setIlpLogs([]);
    setMaxValues(null);
    setProcessingTime(null);

    const currentOptionErrors = validateGAOptions(options);
    setOptionErrors(currentOptionErrors);

    if (Object.keys(currentOptionErrors).length > 0) {
      setError("Corrija os parâmetros do algoritmo genético antes de executar.");
      return;
    }

    setRunning(true);
    await waitForNextPaint();
    const startedAt = performance.now();

    try {
      const bounds = computeMaxValues(problem);
      setMaxValues(bounds);

      const logs: string[] = [];
      const result = geneticAlgorithm(problem, bounds, options, (generation, best) => {
        logs.push(`Geracao ${generation}: Objetivo = ${best.fitness}`);
      });

      setIlpLogs(logs);
      setProcessingTime((performance.now() - startedAt) / 1000);

      if (!result) {
        setError(
          "Não foi possível gerar uma população inicial viável com o GRASP. " +
            "Verifique as restrições (especialmente \">=\" e \"=\")."
        );
        return;
      }

      setIlpResult(result);
    } catch (errorValue: unknown) {
      setError(getErrorMessage(errorValue, "Erro ao rodar o algoritmo."));
    } finally {
      setRunning(false);
    }
  };

  const problemInfo = `${problem.n} variáveis, ${problem.m} restrições`;

  return (
    <div className="space-y-6">
      <GAParametersCard
        options={options}
        errors={optionErrors}
        onChange={handleOptionChange}
        onRestoreDefaults={handleRestoreDefaults}
      />
      <ValidationCard
        problemInfo={problemInfo}
        error={error}
        running={running}
        processingTime={processingTime}
        onRunAlgorithm={handleRunAlgorithm}
      />
      <OptimizationProcessCard
        running={running}
        processingTime={processingTime}
        ilpLogs={ilpLogs}
        options={options}
      />
      <GraphVisualizationCard ilpResult={ilpResult} />
      <ResultsCard ilpResult={ilpResult} ilpLogs={ilpLogs} problem={problem} maxValues={maxValues} />
    </div>
  );
};

export default GeneticAlgorithm;
