export function getLevelSize(levelNumber) {
  const normalizedLevel = Number.isFinite(levelNumber)
    ? Math.max(1, Math.trunc(levelNumber))
    : 1;

  return Math.min(8, 4 + Math.floor((normalizedLevel - 1) / 3));
}

export function createGame(puzzle) {
  return {
    puzzle: clonePuzzle(puzzle),
    size: puzzle.size,
    pairs: clonePuzzle(puzzle).pairs,
    paths: {},
    activePairId: null,
    history: [],
  };
}

export function beginPath(state, cell) {
  const pair = findEndpointPair(state, cell);

  if (!pair) {
    return state;
  }

  return {
    ...state,
    paths: {
      ...state.paths,
      [pair.id]: [copyCell(cell)],
    },
    activePairId: pair.id,
    history: [...(state.history || []), createSnapshot(state)],
  };
}

export function extendPath(state, cell) {
  const pair = state.pairs.find((item) => item.id === state.activePairId);
  const path = pair ? state.paths[pair.id] : null;

  if (!pair || !path || path.length === 0 || !isInBounds(state.size, cell)) {
    return state;
  }

  const last = path[path.length - 1];

  if (!isAdjacent(last, cell)) {
    return state;
  }

  const currentPathIndex = path.findIndex((pathCell) => sameCell(pathCell, cell));

  if (currentPathIndex !== -1) {
    return withPath(state, pair.id, path.slice(0, currentPathIndex + 1));
  }

  if (isPairConnected(pair, path)) {
    return state;
  }

  if (isBlockedByOtherColor(state, pair.id, cell)) {
    return state;
  }

  return withPath(state, pair.id, [...path, copyCell(cell)]);
}

export function getProgress(state) {
  const connected = state.pairs.filter((pair) =>
    isPairConnected(pair, state.paths[pair.id] || []),
  ).length;
  const filled = countFilledCells(state);

  return {
    connected,
    total: state.pairs.length,
    filled,
    totalCells: state.size * state.size,
  };
}

export function undoGame(state) {
  const history = state.history || [];

  if (history.length === 0) {
    return state;
  }

  const previous = history[history.length - 1];

  return {
    ...state,
    paths: clonePaths(previous.paths),
    activePairId: previous.activePairId,
    history: history.slice(0, -1),
  };
}

export function resetGame(state) {
  return {
    ...state,
    paths: {},
    activePairId: null,
    history: [],
  };
}

export function isSolved(state) {
  const progress = getProgress(state);

  return progress.connected === progress.total && progress.filled === progress.totalCells;
}

export function isPairConnected(pair, path) {
  if (path.length < 2) {
    return false;
  }

  const first = path[0];
  const last = path[path.length - 1];

  return (
    (sameCell(first, pair.start) && sameCell(last, pair.end)) ||
    (sameCell(first, pair.end) && sameCell(last, pair.start))
  );
}

function clonePuzzle(puzzle) {
  return {
    size: puzzle.size,
    pairs: puzzle.pairs.map((pair) => ({
      ...pair,
      start: copyCell(pair.start),
      end: copyCell(pair.end),
    })),
  };
}

function withPath(state, pairId, path) {
  return {
    ...state,
    paths: {
      ...state.paths,
      [pairId]: path.map(copyCell),
    },
  };
}

function createSnapshot(state) {
  return {
    paths: clonePaths(state.paths),
    activePairId: state.activePairId,
  };
}

function clonePaths(paths) {
  return Object.fromEntries(
    Object.entries(paths).map(([pairId, path]) => [
      pairId,
      path.map(copyCell),
    ]),
  );
}

function findEndpointPair(state, cell) {
  return state.pairs.find(
    (pair) => sameCell(pair.start, cell) || sameCell(pair.end, cell),
  );
}

function isBlockedByOtherColor(state, activePairId, cell) {
  return state.pairs.some((pair) => {
    if (pair.id === activePairId) {
      return false;
    }

    if (sameCell(pair.start, cell) || sameCell(pair.end, cell)) {
      return true;
    }

    const path = state.paths[pair.id] || [];
    return path.some((pathCell) => sameCell(pathCell, cell));
  });
}

function countFilledCells(state) {
  const occupied = new Set();

  Object.values(state.paths).forEach((path) => {
    path.forEach((cell) => occupied.add(cellKey(cell)));
  });

  return occupied.size;
}

function isInBounds(size, cell) {
  return cell.row >= 0 && cell.row < size && cell.col >= 0 && cell.col < size;
}

function isAdjacent(a, b) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

function sameCell(a, b) {
  return a.row === b.row && a.col === b.col;
}

function cellKey(cell) {
  return `${cell.row}:${cell.col}`;
}

function copyCell(cell) {
  return { row: cell.row, col: cell.col };
}
