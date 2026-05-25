import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

test("app shows and consumes undo and reset counts", () => {
  const elements = createFakeDom();
  const board = elements.get("#board");
  const undoButton = elements.get("#undoButton");
  const resetButton = elements.get("#resetButton");

  runApp(elements);

  assert.equal(elements.get("#undoCount").textContent, "5");
  assert.equal(elements.get("#resetCount").textContent, "3");
  assert.equal(undoButton.disabled, true);
  assert.equal(resetButton.disabled, true);

  board.trigger("pointerdown", { clientX: 1, clientY: 1 });
  board.trigger("pointermove", { clientX: 101, clientY: 1 });

  assert.equal(undoButton.disabled, false);
  assert.equal(resetButton.disabled, false);

  undoButton.trigger("click");

  assert.equal(elements.get("#undoCount").textContent, "4");
  assert.equal(elements.get("#resetCount").textContent, "3");
  assert.equal(elements.get("#fillText").textContent, "Filled: 0/16");
  assert.equal(undoButton.disabled, true);
  assert.equal(resetButton.disabled, true);

  board.trigger("pointerdown", { clientX: 1, clientY: 1 });
  resetButton.trigger("click");

  assert.equal(elements.get("#undoCount").textContent, "4");
  assert.equal(elements.get("#resetCount").textContent, "2");
  assert.equal(elements.get("#fillText").textContent, "Filled: 0/16");
  assert.equal(resetButton.disabled, true);
});

test("app disables undo and reset when their counts are exhausted", () => {
  const elements = createFakeDom();
  const board = elements.get("#board");
  const undoButton = elements.get("#undoButton");
  const resetButton = elements.get("#resetButton");

  runApp(elements);

  for (let index = 0; index < 5; index += 1) {
    board.trigger("pointerdown", { clientX: 1, clientY: 1 });
    undoButton.trigger("click");
  }

  assert.equal(elements.get("#undoCount").textContent, "0");
  assert.equal(undoButton.disabled, true);

  for (let index = 0; index < 3; index += 1) {
    board.trigger("pointerdown", { clientX: 1, clientY: 1 });
    resetButton.trigger("click");
  }

  assert.equal(elements.get("#resetCount").textContent, "0");
  assert.equal(resetButton.disabled, true);
});

function runApp(elements) {
  const document = {
    querySelector: (selector) => elements.get(selector),
    createElement: () => new FakeElement(),
    createElementNS: () => new FakeElement(),
  };

  vm.runInNewContext(readFileSync("src/app.js", "utf8"), { document });
}

function createFakeDom() {
  const elements = new Map([
    ["#board", new FakeElement("#board")],
    ["#levelTitle", new FakeElement("#levelTitle")],
    ["#progressText", new FakeElement("#progressText")],
    ["#sizeText", new FakeElement("#sizeText")],
    ["#fillText", new FakeElement("#fillText")],
    ["#statusText", new FakeElement("#statusText")],
    ["#undoButton", new FakeElement("#undoButton")],
    ["#undoCount", new FakeElement("#undoCount")],
    ["#resetButton", new FakeElement("#resetButton")],
    ["#resetCount", new FakeElement("#resetCount")],
    ["#nextLevelButton", new FakeElement("#nextLevelButton")],
  ]);

  elements.get("#nextLevelButton").append(new FakeElement("span"), new FakeElement("span"));

  return elements;
}

class FakeElement {
  constructor(selector = "") {
    this.selector = selector;
    this.textContent = "";
    this.children = [];
    this.dataset = {};
    this.hidden = false;
    this.disabled = false;
    this.className = "";
    this.listeners = new Map();
    this.classList = {
      add: (...names) => {
        this.className = [this.className, ...names].filter(Boolean).join(" ");
      },
    };
    this.style = {
      setProperty: (name, value) => {
        this.style[name] = value;
      },
    };
  }

  addEventListener(type, handler) {
    this.listeners.set(type, handler);
  }

  setPointerCapture() {}

  getBoundingClientRect() {
    return { left: 0, top: 0, width: 400, height: 400 };
  }

  setAttribute(name, value) {
    this[name] = value;
  }

  append(...nodes) {
    this.children.push(...nodes);
  }

  replaceChildren(...nodes) {
    this.children = nodes;
  }

  querySelector() {
    return this.children[0] || new FakeElement("span");
  }

  trigger(type, event = {}) {
    this.listeners.get(type)?.({
      pointerId: 1,
      preventDefault() {},
      ...event,
    });
  }
}
