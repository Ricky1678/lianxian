import { getLevelSize } from "./game.js";

const COLORS = [
  "#ff4f1f",
  "#ef1d2d",
  "#0b7a7f",
  "#1f8aa5",
  "#5b5fd6",
  "#8f2f70",
  "#f59e0b",
  "#6ea529",
];

const LEVEL_SPECS = [
  { pattern: "spiral", transform: "none", lengths: [4, 4, 4, 4] },
  { pattern: "spiral", transform: "mirrorX", lengths: [5, 3, 5, 3] },
  { pattern: "spiral", transform: "rotate90", lengths: [3, 4, 3, 4, 2] },
  { pattern: "spiral", transform: "none", lengths: [5, 5, 5, 5, 5] },
  { pattern: "spiral", transform: "rotate180", lengths: [6, 4, 5, 6, 4] },
  { pattern: "spiral", transform: "mirrorY", lengths: [4, 4, 5, 4, 4, 4] },
  { pattern: "spiral", transform: "rotate90", lengths: [6, 6, 6, 6, 6, 6] },
  { pattern: "spiral", transform: "mirrorX", lengths: [7, 5, 6, 5, 6, 7] },
  { pattern: "spiral", transform: "rotate270", lengths: [5, 5, 6, 5, 5, 5, 5] },
  { pattern: "spiral", transform: "none", lengths: [7, 7, 7, 7, 7, 7, 7] },
  { pattern: "spiral", transform: "rotate180", lengths: [8, 6, 7, 6, 7, 6, 9] },
  { pattern: "spiral", transform: "mirrorY", lengths: [6, 6, 7, 6, 6, 6, 6, 6] },
  { pattern: "spiral", transform: "rotate90", lengths: [8, 8, 8, 8, 8, 8, 8, 8] },
  { pattern: "spiral", transform: "mirrorX", lengths: [9, 7, 8, 8, 8, 7, 9, 8] },
  { pattern: "spiral", transform: "rotate270", lengths: [7, 8, 9, 7, 8, 9, 7, 9] },
];

export const LEVEL_COUNT = LEVEL_SPECS.length;

export function getPuzzle(levelNumber) {
  const level = clampLevel(levelNumber);
  const spec = LEVEL_SPECS[level - 1];
  const size = getLevelSize(level);
  const path = transformPath(createPath(size, spec.pattern), size, spec.transform);
  const pairs = splitPath(path, spec.lengths).map((solution, index) =>
    createPair(solution, index),
  );

  return {
    level,
    size,
    pairs,
  };
}

function createPair(solution, index) {
  return {
    id: `line-${index + 1}`,
    color: COLORS[index],
    start: { ...solution[0] },
    end: { ...solution[solution.length - 1] },
    solution,
  };
}

function createPath(size, pattern) {
  if (pattern === "spiral") {
    return createSpiralPath(size);
  }

  throw new Error(`Unknown level pattern: ${pattern}`);
}

function createSpiralPath(size) {
  const path = [];
  let top = 0;
  let right = size - 1;
  let bottom = size - 1;
  let left = 0;

  while (top <= bottom && left <= right) {
    for (let col = left; col <= right; col += 1) {
      path.push({ row: top, col });
    }
    top += 1;

    for (let row = top; row <= bottom; row += 1) {
      path.push({ row, col: right });
    }
    right -= 1;

    if (top <= bottom) {
      for (let col = right; col >= left; col -= 1) {
        path.push({ row: bottom, col });
      }
      bottom -= 1;
    }

    if (left <= right) {
      for (let row = bottom; row >= top; row -= 1) {
        path.push({ row, col: left });
      }
      left += 1;
    }
  }

  return path;
}

function transformPath(path, size, transform) {
  return path.map((cell) => transformCell(cell, size, transform));
}

function transformCell(cell, size, transform) {
  if (transform === "mirrorX") {
    return { row: cell.row, col: size - 1 - cell.col };
  }

  if (transform === "mirrorY") {
    return { row: size - 1 - cell.row, col: cell.col };
  }

  if (transform === "rotate90") {
    return { row: cell.col, col: size - 1 - cell.row };
  }

  if (transform === "rotate180") {
    return { row: size - 1 - cell.row, col: size - 1 - cell.col };
  }

  if (transform === "rotate270") {
    return { row: size - 1 - cell.col, col: cell.row };
  }

  return { ...cell };
}

function splitPath(path, lengths) {
  const totalLength = lengths.reduce((total, length) => total + length, 0);

  if (totalLength !== path.length) {
    throw new Error("Level lengths must fill the board exactly");
  }

  let offset = 0;

  return lengths.map((length) => {
    const segment = path.slice(offset, offset + length).map((cell) => ({ ...cell }));
    offset += length;
    return segment;
  });
}

function clampLevel(levelNumber) {
  if (!Number.isFinite(levelNumber)) {
    return 1;
  }

  return Math.min(LEVEL_COUNT, Math.max(1, Math.trunc(levelNumber)));
}
