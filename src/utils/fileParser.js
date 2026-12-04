// src/utils/fileParser.js

export function parseFileContent(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));

  if (lines.length < 3) {
    return null;
  }

  const parseNumbers = (value) =>
    value
      .replace(/^['"]|['"]$/g, "")
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map(Number)
      .filter((item) => Number.isFinite(item));

  function parseExplicitIlp() {
    let startIndex = 0;
    if (lines[0].toLowerCase() === "ilp") {
      startIndex = 1;
    }

    const variableCount = Number.parseInt(lines[startIndex], 10);
    const constraintCount = Number.parseInt(lines[startIndex + 1], 10);

    if (!Number.isInteger(variableCount) || variableCount <= 0) {
      return null;
    }

    if (!Number.isInteger(constraintCount) || constraintCount <= 0) {
      return null;
    }

    const objective = parseNumbers(lines[startIndex + 2]);
    if (objective.length !== variableCount) {
      return null;
    }

    const constraints = [];

    for (let i = 0; i < constraintCount; i++) {
      const line = lines[startIndex + 3 + i];
      if (!line) {
        return null;
      }

      const match = line.match(/(<=|>=|=)/);

      if (match) {
        const sense = match[1];
        const [left, right] = line.split(sense);
        const coefficients = parseNumbers(left);
        const rhs = parseNumbers(right);

        if (coefficients.length !== variableCount || rhs.length !== 1) {
          return null;
        }

        constraints.push({
          coefficients,
          sense,
          rhs: rhs[0],
        });
        continue;
      }

      const values = parseNumbers(line);
      if (values.length !== variableCount + 1) {
        return null;
      }

      constraints.push({
        coefficients: values.slice(0, variableCount),
        sense: "<=",
        rhs: values[variableCount],
      });
    }

    return {
      type: "ilp",
      n: variableCount,
      m: constraintCount,
      objective,
      constraints,
    };
  }

  function parseMatrixStyleIlp() {
    const rows = lines.map(parseNumbers).filter((row) => row.length > 0);
    if (rows.length < 2) {
      return null;
    }

    const objectiveRow = rows[0];
    const constraintRows = rows.slice(1);

    const exactMatch = constraintRows.every((row) => row.length === objectiveRow.length + 1);
    if (exactMatch) {
      return {
        type: "ilp",
        n: objectiveRow.length,
        m: constraintRows.length,
        objective: objectiveRow,
        constraints: constraintRows.map((row) => ({
          coefficients: row.slice(0, objectiveRow.length),
          sense: "<=",
          rhs: row[objectiveRow.length],
        })),
      };
    }

    const sharedWidth = constraintRows.every((row) => row.length === objectiveRow.length);
    if (sharedWidth && objectiveRow.length >= 2) {
      const variableCount = objectiveRow.length - 1;

      return {
        type: "ilp",
        n: variableCount,
        m: constraintRows.length,
        objective: objectiveRow.slice(0, variableCount),
        constraints: constraintRows.map((row) => ({
          coefficients: row.slice(0, variableCount),
          sense: "<=",
          rhs: row[variableCount],
        })),
      };
    }

    return null;
  }

  return parseExplicitIlp() ?? parseMatrixStyleIlp();
}
