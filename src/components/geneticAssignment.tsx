export type ConstraintSense = "<=" | ">=" | "=";

export type ILPConstraint = {
  coefficients: number[];
  sense: ConstraintSense;
  rhs: number;
};

export type ILPProblem = {
  type: "ilp";
  n: number;
  m: number;
  objective: number[];
  constraints: ILPConstraint[];
};

export type Individual = {
  genes: number[];
  fitness: number;
};

export type GAConfig = {
  populationSize: number;
  generations: number;
  crossoverRate: number;
  mutationRate: number;
  tournamentSize: number;
  alpha: number;
};

export const DEFAULT_CONFIG: GAConfig = {
  populationSize: 50,
  generations: 100,
  crossoverRate: 0.8,
  mutationRate: 0.1,
  tournamentSize: 3,
  alpha: 0.3
};

/**
 * Limite superior de cada variável derivado das restrições "<=" e "=" cujos
 * coeficientes são todos não negativos: x_i <= floor(b / a_i) para a_i > 0.
 * Lança erro se alguma variável ficar sem limite.
 */
export function computeMaxValues(problem: ILPProblem): number[] {
  const bounds: number[] = new Array(problem.n).fill(Infinity);

  for (const c of problem.constraints) {
    if (c.sense === ">=" || c.coefficients.some((a) => a < 0)) continue;
    c.coefficients.forEach((a, i) => {
      if (a > 0) bounds[i] = Math.min(bounds[i], Math.max(0, Math.floor(c.rhs / a)));
    });
  }

  const unbounded = bounds
    .map((b, i) => (Number.isFinite(b) ? null : `x${i + 1}`))
    .filter((v): v is string => v !== null);

  if (unbounded.length > 0) {
    throw new Error(
      `Não foi possível determinar limite superior para ${unbounded.join(", ")}. ` +
        "Cada variável precisa aparecer com coeficiente positivo em uma restrição \"<=\" ou \"=\" sem coeficientes negativos."
    );
  }

  return bounds;
}

function evaluate(genes: number[], objective: number[]): number {
  return genes.reduce((sum, g, i) => sum + g * objective[i], 0);
}

function satisfies(c: ILPConstraint, lhs: number): boolean {
  if (c.sense === "<=") return lhs <= c.rhs;
  if (c.sense === ">=") return lhs >= c.rhs;
  return lhs === c.rhs;
}

function isFeasible(
  genes: number[],
  problem: ILPProblem,
  maxValues: number[]
): boolean {
  if (genes.some((g, i) => g < 0 || g > maxValues[i])) return false;
  return problem.constraints.every((c) =>
    satisfies(c, c.coefficients.reduce((sum, a, i) => sum + a * genes[i], 0))
  );
}

function grasp(
  problem: ILPProblem,
  maxValues: number[],
  alpha: number
): Individual | null {
  const { n, objective, constraints } = problem;
  const genes: number[] = new Array(n).fill(0);
  const lhs: number[] = constraints.map(() => 0);

  while (true) {
    const candidates: number[] = [];

    for (let i = 0; i < n; i++) {
      if (genes[i] >= maxValues[i]) continue;

      const cabe = constraints.every((c, k) => c.sense !== "<=" || lhs[k] + c.coefficients[i] <= c.rhs);

      if (cabe) candidates.push(i);
    }

    if (candidates.length === 0) break;

    const gains = candidates.map((i) => objective[i]);
    const max = Math.max(...gains);
    const min = Math.min(...gains);
    const rcl = candidates.filter((i) => objective[i] >= max - alpha * (max - min));
    const chosen = rcl[Math.floor(Math.random() * rcl.length)];
    genes[chosen]++;
    constraints.forEach((c, k) => (lhs[k] += c.coefficients[chosen]));
  }

  if (!constraints.every((c, k) => satisfies(c, lhs[k]))) return null;

  return { genes, fitness: evaluate(genes, objective) };
}

export function geneticAlgorithm(
  problem: ILPProblem,
  maxValues: number[],
  config: GAConfig = DEFAULT_CONFIG,
  onGeneration?: (generation: number, best: Individual) => void
): Individual | null {
  const {
    populationSize,
    generations,
    crossoverRate,
    mutationRate,
    tournamentSize,
    alpha // parâmetro do GRASP
  } = config;

  if (
    maxValues.length !== problem.n ||
    populationSize < 2 ||
    tournamentSize < 1 ||
    tournamentSize > populationSize ||
    [alpha, crossoverRate, mutationRate].some((p) => p < 0 || p > 1)
  ) {
    throw new Error("Parâmetros inválidos.");
  }
  let population: Individual[] = [];

  for (
    let tentativa = 0;
    tentativa < populationSize * 100 && population.length < populationSize;
    tentativa++
  ) {
    const individual = grasp(problem, maxValues, alpha);
    if (individual) population.push(individual);
  }

  if (population.length < populationSize) return null;

  const randomIndividual = () => population[Math.floor(Math.random() * population.length)];
  const select = (): Individual => {
    let best = randomIndividual();
    for (let t = 1; t < tournamentSize; t++) {
      const challenger = randomIndividual();
      if (challenger.fitness > best.fitness) best = challenger;
    }
    return best;
  };

  const fittest = (pop: Individual[]) => pop.reduce((a, b) => (a.fitness >= b.fitness ? a : b));

  let best = fittest(population);

  for (let g = 0; g < generations; g++) {
    const next: Individual[] = [best]; // elitismo

    while (next.length < populationSize) {
      const parent1 = select();
      const parent2 = select();
      let child = parent1;

      if (Math.random() < crossoverRate) {
        const point = 1 + Math.floor(Math.random() * (problem.n - 1));
        const genes = [
          ...parent1.genes.slice(0, point),
          ...parent2.genes.slice(point)
        ];

        if (isFeasible(genes, problem, maxValues)) {
          child = { genes, fitness: evaluate(genes, problem.objective) };
        } else {
          const novo = grasp(problem, maxValues, alpha);
          if (novo) child = novo;
        }
      }

      if (Math.random() < mutationRate) {
        const genes = [...child.genes];
        genes[Math.floor(Math.random() * problem.n)] +=
          Math.random() < 0.5 ? 1 : -1;

        if (isFeasible(genes, problem, maxValues)) {
          child = { genes, fitness: evaluate(genes, problem.objective) };
        }
      }
      next.push(child);
    }
    population = next;
    best = fittest(population);
    onGeneration?.(g + 1, best);
  }
  return best;
}