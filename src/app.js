(() => {
  const UNDO_LIMIT = 5;
  const RESET_LIMIT = 3;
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
  const LEVEL_COUNT = LEVEL_SPECS.length;

  const board = document.querySelector("#board");
  const levelTitle = document.querySelector("#levelTitle");
  const progressText = document.querySelector("#progressText");
  const sizeText = document.querySelector("#sizeText");
  const fillText = document.querySelector("#fillText");
  const statusText = document.querySelector("#statusText");
  const undoButton = document.querySelector("#undoButton");
  const undoCount = document.querySelector("#undoCount");
  const resetButton = document.querySelector("#resetButton");
  const resetCount = document.querySelector("#resetCount");
  const nextLevelButton = document.querySelector("#nextLevelButton");

  let currentLevel = 1;
  let puzzle = getPuzzle(currentLevel);
  let state = createGame(puzzle);
  let remainingUndo = UNDO_LIMIT;
  let remainingReset = RESET_LIMIT;
  let isDrawing = false;

  render();

  board.addEventListener("pointerdown", handlePointerDown);
  board.addEventListener("pointermove", handlePointerMove);
  board.addEventListener("pointerup", stopDrawing);
  board.addEventListener("pointercancel", stopDrawing);
  board.addEventListener("lostpointercapture", stopDrawing);
  undoButton.addEventListener("click", handleUndo);
  resetButton.addEventListener("click", handleReset);
  nextLevelButton.addEventListener("click", loadNextLevel);

  function handlePointerDown(event) {
    const cell = cellFromPointer(event);
    const nextState = beginPath(state, cell);

    if (nextState === state) {
      return;
    }

    state = nextState;
    isDrawing = true;
    board.setPointerCapture(event.pointerId);
    render();
  }

  function handlePointerMove(event) {
    if (!isDrawing) {
      return;
    }

    event.preventDefault();
    const cell = cellFromPointer(event);
    const nextState = extendPath(state, cell);

    if (nextState !== state) {
      state = nextState;
      render();
    }
  }

  function stopDrawing() {
    isDrawing = false;
  }

  function handleUndo() {
    if (remainingUndo <= 0) {
      return;
    }

    const nextState = undoGame(state);

    if (nextState === state) {
      return;
    }

    state = nextState;
    remainingUndo -= 1;
    isDrawing = false;
    render();
  }

  function handleReset() {
    const progress = getProgress(state);

    if (remainingReset <= 0 || progress.filled === 0) {
      return;
    }

    state = resetGame(state);
    remainingReset -= 1;
    isDrawing = false;
    render();
  }

  function loadNextLevel() {
    currentLevel = currentLevel >= LEVEL_COUNT ? 1 : currentLevel + 1;
    puzzle = getPuzzle(currentLevel);
    state = createGame(puzzle);
    remainingUndo = UNDO_LIMIT;
    remainingReset = RESET_LIMIT;
    isDrawing = false;
    render();
  }

  function render() {
    const progress = getProgress(state);
    const solved = isSolved(state);

    board.style.setProperty("--size", puzzle.size);
    levelTitle.textContent = String(currentLevel);
    progressText.textContent = `已连接 ${progress.connected}/${progress.total}`;
    sizeText.textContent = `Size: ${puzzle.size}x${puzzle.size}`;
    fillText.textContent = `Filled: ${progress.filled}/${progress.totalCells}`;
    statusText.textContent = solved
      ? currentLevel === LEVEL_COUNT
        ? "已完成全部关卡"
        : "通关"
      : `第 ${currentLevel} 关`;
    nextLevelButton.hidden = !solved;
    undoButton.disabled = !canUndo(state) || remainingUndo === 0;
    resetButton.disabled = progress.filled === 0 || remainingReset === 0;
    undoCount.textContent = String(remainingUndo);
    resetCount.textContent = String(remainingReset);
    nextLevelButton.querySelector("span").textContent =
      currentLevel === LEVEL_COUNT ? "回到第 1 关" : "下一关";

    board.replaceChildren(createPathsLayer(), createCellsLayer());
  }

  function createPathsLayer() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("paths-layer");
    svg.setAttribute("viewBox", `0 0 ${puzzle.size} ${puzzle.size}`);
    svg.setAttribute("aria-hidden", "true");

    puzzle.pairs.forEach((pair) => {
      const path = state.paths[pair.id] || [];

      if (path.length < 2) {
        return;
      }

      const polyline = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "polyline",
      );
      polyline.setAttribute(
        "points",
        path.map((cell) => `${cell.col + 0.5},${cell.row + 0.5}`).join(" "),
      );
      polyline.setAttribute("fill", "none");
      polyline.setAttribute("stroke", pair.color);
      polyline.setAttribute("stroke-width", "0.48");
      polyline.setAttribute("stroke-linecap", "round");
      polyline.setAttribute("stroke-linejoin", "round");
      svg.append(polyline);
    });

    return svg;
  }

  function createCellsLayer() {
    const layer = document.createElement("div");
    layer.className = "cells-layer";

    for (let row = 0; row < puzzle.size; row += 1) {
      for (let col = 0; col < puzzle.size; col += 1) {
        const cell = document.createElement("div");
        const endpoint = findEndpoint({ row, col });

        cell.className = "cell";
        cell.dataset.row = String(row);
        cell.dataset.col = String(col);

        if (endpoint) {
          const dot = document.createElement("span");
          dot.className = "dot";
          dot.style.setProperty("--dot-color", endpoint.color);
          cell.append(dot);
        }

        layer.append(cell);
      }
    }

    return layer;
  }

  function findEndpoint(cell) {
    return puzzle.pairs.find(
      (pair) => sameCell(pair.start, cell) || sameCell(pair.end, cell),
    );
  }

  function cellFromPointer(event) {
    const rect = board.getBoundingClientRect();
    const col = Math.floor(
      ((event.clientX - rect.left) / rect.width) * puzzle.size,
    );
    const row = Math.floor(
      ((event.clientY - rect.top) / rect.height) * puzzle.size,
    );

    return { row, col };
  }

  function getPuzzle(levelNumber) {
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
      const segment = path
        .slice(offset, offset + length)
        .map((cell) => ({ ...cell }));
      offset += length;
      return segment;
    });
  }

  function getLevelSize(levelNumber) {
    const normalizedLevel = Number.isFinite(levelNumber)
      ? Math.max(1, Math.trunc(levelNumber))
      : 1;

    return Math.min(8, 4 + Math.floor((normalizedLevel - 1) / 3));
  }

  function clampLevel(levelNumber) {
    if (!Number.isFinite(levelNumber)) {
      return 1;
    }

    return Math.min(LEVEL_COUNT, Math.max(1, Math.trunc(levelNumber)));
  }

  function createGame(sourcePuzzle) {
    return {
      puzzle: clonePuzzle(sourcePuzzle),
      size: sourcePuzzle.size,
      pairs: clonePuzzle(sourcePuzzle).pairs,
      paths: {},
      activePairId: null,
      history: [],
    };
  }

  function beginPath(currentState, cell) {
    const pair = findEndpointPair(currentState, cell);

    if (!pair) {
      return currentState;
    }

    return {
      ...currentState,
      paths: {
        ...currentState.paths,
        [pair.id]: [copyCell(cell)],
      },
      activePairId: pair.id,
      history: [...(currentState.history || []), createSnapshot(currentState)],
    };
  }

  function extendPath(currentState, cell) {
    const pair = currentState.pairs.find(
      (item) => item.id === currentState.activePairId,
    );
    const path = pair ? currentState.paths[pair.id] : null;

    if (!pair || !path || path.length === 0 || !isInBounds(currentState.size, cell)) {
      return currentState;
    }

    const last = path[path.length - 1];

    if (!isAdjacent(last, cell)) {
      return currentState;
    }

    const currentPathIndex = path.findIndex((pathCell) =>
      sameCell(pathCell, cell),
    );

    if (currentPathIndex !== -1) {
      return withPath(currentState, pair.id, path.slice(0, currentPathIndex + 1));
    }

    if (isPairConnected(pair, path)) {
      return currentState;
    }

    if (isBlockedByOtherColor(currentState, pair.id, cell)) {
      return currentState;
    }

    return withPath(currentState, pair.id, [...path, copyCell(cell)]);
  }

  function getProgress(currentState) {
    const connected = currentState.pairs.filter((pair) =>
      isPairConnected(pair, currentState.paths[pair.id] || []),
    ).length;
    const filled = countFilledCells(currentState);

    return {
      connected,
      total: currentState.pairs.length,
      filled,
      totalCells: currentState.size * currentState.size,
    };
  }

  function undoGame(currentState) {
    const history = currentState.history || [];

    if (history.length === 0) {
      return currentState;
    }

    const previous = history[history.length - 1];

    return {
      ...currentState,
      paths: clonePaths(previous.paths),
      activePairId: previous.activePairId,
      history: history.slice(0, -1),
    };
  }

  function resetGame(currentState) {
    return {
      ...currentState,
      paths: {},
      activePairId: null,
      history: [],
    };
  }

  function canUndo(currentState) {
    return (currentState.history || []).length > 0;
  }

  function isSolved(currentState) {
    const progress = getProgress(currentState);

    return (
      progress.connected === progress.total &&
      progress.filled === progress.totalCells
    );
  }

  function isPairConnected(pair, path) {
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

  function clonePuzzle(sourcePuzzle) {
    return {
      size: sourcePuzzle.size,
      pairs: sourcePuzzle.pairs.map((pair) => ({
        ...pair,
        start: copyCell(pair.start),
        end: copyCell(pair.end),
      })),
    };
  }

  function withPath(currentState, pairId, path) {
    return {
      ...currentState,
      paths: {
        ...currentState.paths,
        [pairId]: path.map(copyCell),
      },
    };
  }

  function createSnapshot(currentState) {
    return {
      paths: clonePaths(currentState.paths),
      activePairId: currentState.activePairId,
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

  function findEndpointPair(currentState, cell) {
    return currentState.pairs.find(
      (pair) => sameCell(pair.start, cell) || sameCell(pair.end, cell),
    );
  }

  function isBlockedByOtherColor(currentState, activePairId, cell) {
    return currentState.pairs.some((pair) => {
      if (pair.id === activePairId) {
        return false;
      }

      if (sameCell(pair.start, cell) || sameCell(pair.end, cell)) {
        return true;
      }

      const path = currentState.paths[pair.id] || [];
      return path.some((pathCell) => sameCell(pathCell, cell));
    });
  }

  function countFilledCells(currentState) {
    const occupied = new Set();

    Object.values(currentState.paths).forEach((path) => {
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
})();
