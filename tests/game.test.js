import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  beginPath,
  createGame,
  extendPath,
  getLevelSize,
  getProgress,
  isSolved,
  resetGame,
  undoGame,
} from "../src/game.js";
import { getPuzzle, LEVEL_COUNT } from "../src/levels.js";

const puzzle = {
  size: 4,
  pairs: [
    {
      id: "red",
      color: "#ef4444",
      start: { row: 0, col: 0 },
      end: { row: 1, col: 3 },
    },
    {
      id: "blue",
      color: "#3b82f6",
      start: { row: 2, col: 0 },
      end: { row: 3, col: 3 },
    },
  ],
};

test("level size starts at 4 and caps at 8", () => {
  assert.equal(getLevelSize(1), 4);
  assert.equal(getLevelSize(2), 4);
  assert.equal(getLevelSize(3), 4);
  assert.equal(getLevelSize(4), 5);
  assert.equal(getLevelSize(6), 5);
  assert.equal(getLevelSize(7), 6);
  assert.equal(getLevelSize(10), 7);
  assert.equal(getLevelSize(13), 8);
  assert.equal(getLevelSize(30), 8);
});

test("beginPath starts a path from a matching endpoint", () => {
  const state = createGame(puzzle);

  const next = beginPath(state, { row: 0, col: 0 });

  assert.equal(next.activePairId, "red");
  assert.deepEqual(next.paths.red, [{ row: 0, col: 0 }]);
});

test("beginPath ignores cells that are not endpoints", () => {
  const state = createGame(puzzle);

  const next = beginPath(state, { row: 0, col: 1 });

  assert.equal(next.activePairId, null);
  assert.deepEqual(next.paths, {});
});

test("extendPath ignores diagonal moves, jumps, and out-of-bounds cells", () => {
  let state = createGame(puzzle);
  state = beginPath(state, { row: 0, col: 0 });

  assert.deepEqual(extendPath(state, { row: 1, col: 1 }).paths.red, [
    { row: 0, col: 0 },
  ]);
  assert.deepEqual(extendPath(state, { row: 0, col: 2 }).paths.red, [
    { row: 0, col: 0 },
  ]);
  assert.deepEqual(extendPath(state, { row: -1, col: 0 }).paths.red, [
    { row: 0, col: 0 },
  ]);
});

test("extendPath cannot enter another color path or endpoint", () => {
  let state = createGame(puzzle);
  state = beginPath(state, { row: 2, col: 0 });
  state = extendPath(state, { row: 2, col: 1 });
  state = extendPath(state, { row: 2, col: 2 });

  state = beginPath(state, { row: 0, col: 0 });
  state = extendPath(state, { row: 1, col: 0 });
  const blockedByEndpoint = extendPath(state, { row: 2, col: 0 });

  assert.deepEqual(blockedByEndpoint.paths.red, [
    { row: 0, col: 0 },
    { row: 1, col: 0 },
  ]);

  state = extendPath(state, { row: 1, col: 1 });
  const blockedByPath = extendPath(state, { row: 2, col: 1 });

  assert.deepEqual(blockedByPath.paths.red, [
    { row: 0, col: 0 },
    { row: 1, col: 0 },
    { row: 1, col: 1 },
  ]);
});

test("extendPath trims the current path when returning to an earlier cell", () => {
  let state = createGame(puzzle);
  state = beginPath(state, { row: 0, col: 0 });
  state = extendPath(state, { row: 1, col: 0 });
  state = extendPath(state, { row: 1, col: 1 });
  state = extendPath(state, { row: 0, col: 1 });

  state = extendPath(state, { row: 1, col: 1 });

  assert.deepEqual(state.paths.red, [
    { row: 0, col: 0 },
    { row: 1, col: 0 },
    { row: 1, col: 1 },
  ]);
});

test("connecting the matching endpoint counts the pair as complete", () => {
  let state = createGame(puzzle);
  state = beginPath(state, { row: 0, col: 0 });
  state = extendPath(state, { row: 0, col: 1 });
  state = extendPath(state, { row: 0, col: 2 });
  state = extendPath(state, { row: 0, col: 3 });
  state = extendPath(state, { row: 1, col: 3 });

  assert.equal(getProgress(state).connected, 1);
  assert.equal(getProgress(state).total, 2);
  assert.equal(isSolved(state), false);
});

test("isSolved requires every pair connected and every cell filled", () => {
  let state = createGame(puzzle);
  state = beginPath(state, { row: 0, col: 0 });
  state = extendPath(state, { row: 0, col: 1 });
  state = extendPath(state, { row: 0, col: 2 });
  state = extendPath(state, { row: 0, col: 3 });
  state = extendPath(state, { row: 1, col: 3 });
  state = beginPath(state, { row: 2, col: 0 });
  state = extendPath(state, { row: 2, col: 1 });
  state = extendPath(state, { row: 2, col: 2 });
  state = extendPath(state, { row: 2, col: 3 });
  state = extendPath(state, { row: 3, col: 3 });

  assert.equal(getProgress(state).connected, 2);
  assert.equal(isSolved(state), false);

  state = createGame({
    size: 2,
    pairs: [
      {
        id: "red",
        color: "#ef4444",
        start: { row: 0, col: 0 },
        end: { row: 0, col: 1 },
      },
      {
        id: "blue",
        color: "#3b82f6",
        start: { row: 1, col: 0 },
        end: { row: 1, col: 1 },
      },
    ],
  });
  state = beginPath(state, { row: 0, col: 0 });
  state = extendPath(state, { row: 0, col: 1 });
  state = beginPath(state, { row: 1, col: 0 });
  state = extendPath(state, { row: 1, col: 1 });

  assert.equal(isSolved(state), true);
});

test("undoGame restores the state before the current drawing operation", () => {
  let state = createGame(puzzle);
  state = beginPath(state, { row: 0, col: 0 });
  state = extendPath(state, { row: 0, col: 1 });
  state = extendPath(state, { row: 0, col: 2 });

  state = undoGame(state);

  assert.deepEqual(state.paths, {});
  assert.equal(state.activePairId, null);
});

test("undoGame keeps earlier drawing operations while undoing the latest one", () => {
  let state = createGame(puzzle);
  state = beginPath(state, { row: 0, col: 0 });
  state = extendPath(state, { row: 0, col: 1 });
  state = extendPath(state, { row: 0, col: 2 });
  state = beginPath(state, { row: 2, col: 0 });
  state = extendPath(state, { row: 2, col: 1 });
  state = extendPath(state, { row: 2, col: 2 });

  state = undoGame(state);

  assert.deepEqual(state.paths, {
    red: [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ],
  });
  assert.equal(state.activePairId, "red");
});

test("undoGame leaves the state unchanged when there is no history", () => {
  const state = createGame(puzzle);

  assert.equal(undoGame(state), state);
});

test("resetGame clears paths, active pair, and undo history for the current level", () => {
  let state = createGame(puzzle);
  state = beginPath(state, { row: 0, col: 0 });
  state = extendPath(state, { row: 0, col: 1 });

  state = resetGame(state);

  assert.deepEqual(state.paths, {});
  assert.equal(state.activePairId, null);
  assert.equal(getProgress(state).filled, 0);
  assert.equal(undoGame(state), state);
});

test("level puzzles grow from 4x4 to a maximum of 8x8", () => {
  assert.equal(LEVEL_COUNT, 15);
  assert.equal(getPuzzle(1).size, 4);
  assert.equal(getPuzzle(2).size, 4);
  assert.equal(getPuzzle(3).size, 4);
  assert.equal(getPuzzle(4).size, 5);
  assert.equal(getPuzzle(6).size, 5);
  assert.equal(getPuzzle(7).size, 6);
  assert.equal(getPuzzle(9).size, 6);
  assert.equal(getPuzzle(10).size, 7);
  assert.equal(getPuzzle(12).size, 7);
  assert.equal(getPuzzle(13).size, 8);
  assert.equal(getPuzzle(15).size, 8);
  assert.equal(getPuzzle(99).size, 8);
});

test("each built-in level has a complete non-overlapping solution", () => {
  for (let level = 1; level <= LEVEL_COUNT; level += 1) {
    const puzzle = getPuzzle(level);
    let state = createGame(puzzle);

    for (const pair of puzzle.pairs) {
      const [first, ...rest] = pair.solution;
      state = beginPath(state, first);
      for (const cell of rest) {
        state = extendPath(state, cell);
      }
    }

    assert.equal(
      isSolved(state),
      true,
      `expected level ${level} to solve cleanly`,
    );
  }
});

test("built-in levels avoid simple row-edge endpoint layouts", () => {
  for (let level = 1; level <= LEVEL_COUNT; level += 1) {
    const puzzle = getPuzzle(level);
    const simpleRowPairs = puzzle.pairs.filter(
      (pair) =>
        pair.start.row === pair.end.row &&
        pair.start.col !== pair.end.col &&
        (pair.start.col === 0 || pair.start.col === puzzle.size - 1) &&
        (pair.end.col === 0 || pair.end.col === puzzle.size - 1),
    );

    assert.notEqual(
      simpleRowPairs.length,
      puzzle.pairs.length,
      `level ${level} should not be only row-edge straight pairs`,
    );
  }
});

test("later level tiers have more total solution turns", () => {
  const tierTurns = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
    [10, 11, 12],
    [13, 14, 15],
  ].map((levels) =>
    levels.reduce(
      (total, level) =>
        total +
        getPuzzle(level).pairs.reduce(
          (levelTotal, pair) => levelTotal + countTurns(pair.solution),
          0,
        ),
      0,
    ),
  );

  for (let index = 1; index < tierTurns.length; index += 1) {
    assert.ok(
      tierTurns[index] > tierTurns[index - 1],
      `tier ${index + 1} should have more turns than tier ${index}`,
    );
  }
});

test("index uses a classic script so it works when opened directly", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /<script\s+defer\s+src="\.\/src\/app\.js"><\/script>/);
  assert.doesNotMatch(html, /type="module"/);
});

test("index includes undo and reset controls", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /id="undoButton"/);
  assert.match(html, /id="undoCount"/);
  assert.match(html, /id="resetButton"/);
  assert.match(html, /id="resetCount"/);
});

function countTurns(path) {
  let turns = 0;
  let previousDirection = null;

  for (let index = 1; index < path.length; index += 1) {
    const direction = {
      row: path[index].row - path[index - 1].row,
      col: path[index].col - path[index - 1].col,
    };

    if (
      previousDirection &&
      (direction.row !== previousDirection.row ||
        direction.col !== previousDirection.col)
    ) {
      turns += 1;
    }

    previousDirection = direction;
  }

  return turns;
}
