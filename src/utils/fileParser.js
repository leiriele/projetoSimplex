// src/utils/fileParser.js

// Retorna o problema interpretado ou lança Error com a linha (original) e o que era esperado.
export function parseFileContent(text) {
  // Guarda o número da linha original (contando linhas em branco e comentários).
  const lines = text
    .split(/\r?\n/)
    .map((line, index) => ({ text: line.trim(), lineNo: index + 1 }))
    .filter((line) => line.text.length > 0 && !line.text.startsWith("#"));

  if (lines.length < 3) {
    throw new Error(
      "O arquivo precisa ter pelo menos 3 linhas com dados (sem contar linhas em branco e comentários)."
    );
  }

  const parseNumbers = (value, lineNo) =>
    value
      .replace(/^['"]|['"]$/g, "")
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map((token) => {
        const number = Number(token);
        if (!Number.isFinite(number)) {
          throw new Error(`Linha ${lineNo}: valor inválido '${token}'.`);
        }
        return number;
      });

  const parsePositiveInteger = (line, what) => {
    const values = parseNumbers(line.text, line.lineNo);
    if (values.length !== 1 || !Number.isInteger(values[0]) || values[0] <= 0) {
      throw new Error(`Linha ${line.lineNo}: esperado ${what} (um inteiro > 0), encontrado '${line.text}'.`);
    }
    return values[0];
  };

  function parseExplicitIlp() {
    let startIndex = 0;
    if (lines[0].text.toLowerCase() === "ilp") {
      startIndex = 1;
    }

    const nLine = lines[startIndex];
    const mLine = lines[startIndex + 1];
    const objectiveLine = lines[startIndex + 2];

    if (!nLine || !mLine || !objectiveLine) {
      throw new Error("Esperadas as linhas de n, m e da função objetivo, mas o arquivo terminou antes.");
    }

    const variableCount = parsePositiveInteger(nLine, "o número de variáveis n");
    const constraintCount = parsePositiveInteger(mLine, "o número de restrições m");

    const objective = parseNumbers(objectiveLine.text, objectiveLine.lineNo);
    if (objective.length !== variableCount) {
      throw new Error(
        `Linha ${objectiveLine.lineNo}: esperados ${variableCount} coeficientes na função objetivo, encontrados ${objective.length}.`
      );
    }

    const constraintLines = lines.slice(startIndex + 3);
    if (constraintLines.length !== constraintCount) {
      throw new Error(
        `Linha ${mLine.lineNo}: esperadas ${constraintCount} restrições, encontradas ${constraintLines.length}.`
      );
    }

    const constraints = constraintLines.map(({ text: line, lineNo }) => {
      const match = line.match(/(<=|>=|=)/);

      if (match) {
        const sense = match[1];
        const parts = line.split(sense);
        if (parts.length !== 2) {
          throw new Error(`Linha ${lineNo}: esperado um único operador '${sense}'.`);
        }

        const coefficients = parseNumbers(parts[0], lineNo);
        const rhs = parseNumbers(parts[1], lineNo);

        if (coefficients.length !== variableCount) {
          throw new Error(
            `Linha ${lineNo}: esperados ${variableCount} coeficientes antes de '${sense}', encontrados ${coefficients.length}.`
          );
        }
        if (rhs.length !== 1) {
          throw new Error(`Linha ${lineNo}: esperado 1 valor após '${sense}', encontrados ${rhs.length}.`);
        }

        return { coefficients, sense, rhs: rhs[0] };
      }

      const values = parseNumbers(line, lineNo);
      if (values.length !== variableCount + 1) {
        throw new Error(
          `Linha ${lineNo}: esperados ${variableCount + 1} valores (${variableCount} coeficientes e o termo independente), encontrados ${values.length}.`
        );
      }

      return {
        coefficients: values.slice(0, variableCount),
        sense: "<=",
        rhs: values[variableCount],
      };
    });

    return {
      type: "ilp",
      n: variableCount,
      m: constraintCount,
      objective,
      constraints,
    };
  }

  function parseMatrixStyleIlp() {
    const rows = lines.map((line) => ({ values: parseNumbers(line.text, line.lineNo), lineNo: line.lineNo }));

    const objectiveRow = rows[0];
    const constraintRows = rows.slice(1);
    const width = objectiveRow.values.length;

    const exactMatch = constraintRows.every((row) => row.values.length === width + 1);
    if (exactMatch) {
      return {
        type: "ilp",
        n: width,
        m: constraintRows.length,
        objective: objectiveRow.values,
        constraints: constraintRows.map((row) => ({
          coefficients: row.values.slice(0, width),
          sense: "<=",
          rhs: row.values[width],
        })),
      };
    }

    const sharedWidth = constraintRows.every((row) => row.values.length === width);
    if (sharedWidth && width >= 2) {
      if (objectiveRow.values[width - 1] !== 0) {
        throw new Error(
          `Linha ${objectiveRow.lineNo}: no formato matriz, o último valor da primeira linha deve ser 0. ` +
            "Se o objetivo tem n coeficientes, use o formato explícito."
        );
      }

      const variableCount = width - 1;

      return {
        type: "ilp",
        n: variableCount,
        m: constraintRows.length,
        objective: objectiveRow.values.slice(0, variableCount),
        constraints: constraintRows.map((row) => ({
          coefficients: row.values.slice(0, variableCount),
          sense: "<=",
          rhs: row.values[variableCount],
        })),
      };
    }

    // Largura esperada definida pela primeira restrição (width + 1 ou width).
    const firstWidth = constraintRows[0].values.length;
    const expected = firstWidth === width ? width : width + 1;
    const badRow = constraintRows.find((row) => row.values.length !== expected);
    if (!badRow) {
      throw new Error(
        `Linha ${objectiveRow.lineNo}: esperados pelo menos 2 valores na primeira linha, encontrados ${width}.`
      );
    }
    throw new Error(
      `Linha ${badRow.lineNo}: esperados ${expected} valores por restrição ` +
        `(a primeira linha tem ${width}), encontrados ${badRow.values.length}.`
    );
  }

  let explicitError;
  try {
    return parseExplicitIlp();
  } catch (error) {
    explicitError = error;
  }

  try {
    return parseMatrixStyleIlp();
  } catch (matrixError) {
    throw new Error(`Formato explícito: ${explicitError.message} | Formato matriz: ${matrixError.message}`);
  }
}
