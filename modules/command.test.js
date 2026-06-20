// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Point } from "./point.js";
import { Range } from "./range.js";

setParser(new MockDOMParser());

const point0 = Point.of(0, { nodeType: 3 });
const point3 = Point.of(3, { nodeType: 3 });
const point6 = Point.of(6, { nodeType: 3 });
const point9 = Point.of(9, { nodeType: 3 });

const rangeA = Range.of(point0, point3);
const rangeB = Range.of(point3, point6);
const rangeC = Range.of(point6, point9);

function testCommand({ assumeHTML, expectHTML, make }) {
  const document = parseDocument(assumeHTML);
  const operation = make(document);

  it("works", () => {
    expect(document.body.innerHTML).toEqual(expectHTML);
  });

  it("reverts", () => {
    operation.undo();
    expect(document.body.innerHTML).toEqual(assumeHTML);
  });

  it("repeats", () => {
    operation.do();
    expect(document.body.innerHTML).toEqual(expectHTML);
  });
}

function testMerge({ last, next, want }) {
  it("works", () => {
    expect(last.mergesWith(next)).toBe(want);
  });
}

describe("command creates in Block mode", () => {
  const command = Command.createBlock(rangeA, (_) => rangeB);
  expect(command.getMode()).toBe(true);
  expect(command.getUndoRange()).toEqual(rangeA);
  expect(command.getUndoRange()).not.toBe(rangeA);
  expect(command.getRedoRange()).toEqual(rangeB);
  expect(command.getRedoRange()).not.toBe(rangeB);
});

describe("command creates in Inline mode", () => {
  const command = Command.createInline(rangeA, (_) => rangeB);
  expect(command.getMode()).toBe(false);
  expect(command.getUndoRange()).toEqual(rangeA);
  expect(command.getUndoRange()).not.toBe(rangeA);
  expect(command.getRedoRange()).toEqual(rangeB);
  expect(command.getRedoRange()).not.toBe(rangeB);
});

describe("command merges", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    undoRange: Range.of(point0, point3),
    redoRange: Range.of(point0, point3),
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: Range.of(point3, point6),
    redoRange: Range.of(point3, point6),
  });
  const both = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "MAR" }],
    undoRange: Range.of(point0, point3),
    redoRange: Range.of(point0, point6),
  });
  expect(last.mergedWith(next)).toEqual(both);
});

describe("does append", () =>
  testCommand({
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    make: (document) =>
      (new Command()).append(
        document.querySelector("p"),
        document.createTextNode(" MAR"),
      ),
  }));

describe("does insert", () =>
  testCommand({
    assumeHTML: "<p><b>JAN</b><i>MAR</i></p>",
    expectHTML: "<p><b>JAN</b> FEB <i>MAR</i></p>",
    make: (document) =>
      (new Command()).insert(
        document.querySelector("p"),
        document.createTextNode(" FEB "),
        document.querySelector("i"),
      ),
  }));

describe("does remove", () =>
  testCommand({
    assumeHTML: "<p><b>JAN</b><i>FEB</i></p>",
    expectHTML: "<p><b>JAN</b></p>",
    make: (document) =>
      (new Command()).remove(
        document.querySelector("p"),
        document.querySelector("i"),
      ),
  }));

describe("does replace", () =>
  testCommand({
    assumeHTML: "<p><b>JAN</b><i>FEB</i></p>",
    expectHTML: "<p><b>JAN</b>MAR</p>",
    make: (document) =>
      (new Command()).replace(
        document.querySelector("p"),
        document.createTextNode("MAR"),
        document.querySelector("i"),
      ),
  }));

describe("does assign", () =>
  testCommand({
    assumeHTML: "<p><b>JAN</b><i>FEB</i></p>",
    expectHTML: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      (new Command()).assign(
        document.querySelector("i").firstChild,
        "MAR",
      ),
  }));

describe("does attribute", () =>
  testCommand({
    assumeHTML: `<p><b>JAN</b><i class="a">FEB</i></p>`,
    expectHTML: `<p><b>JAN</b><i class="b">FEB</i></p>`,
    make: (document) =>
      (new Command()).attribute(
        document.querySelector("i"),
        "class",
        "b",
      ),
  }));

describe("does sub", () =>
  testCommand({
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>JAN FEB MAR APR</p>",
    make: (document) => {
      const command = new Command();
      command.sub((command) => {
        command.append(
          document.querySelector("p"),
          document.createTextNode(" MAR"),
        );
      });
      command.sub((command) => {
        command.append(
          document.querySelector("p"),
          document.createTextNode(" APR"),
        );
      });
      return command;
    },
  }));

describe("merges", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(true);
});

describe("does not merge due to last length", () => {
  const last = Object.assign(new Command(), {
    operations: [
      { node: 1, oldValue: "JAN", newValue: "FEB" },
      { node: 1, oldValue: "FEB", newValue: "MAR" },
    ],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(false);
});

describe("does not merge due to next length", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [
      { node: 1, oldValue: "FEB", newValue: "MAR" },
      { node: 1, oldValue: "MAR", newValue: "APR" },
    ],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(false);
});

describe("does not merge due to differing node", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 2, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(false);
});

describe("does not merge due to last name", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, name: "a", oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(false);
});

describe("does not merge due to next name", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, name: "b", oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(false);
});

describe("does not merge due to last newValue", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(false);
});

describe("does not merge due to next oldValue", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, newValue: "MAR" }],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(false);
});

describe("does not merge due to differing value", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "MAR", newValue: "APR" }],
    undoRange: rangeB,
  });
  expect(last.mergesWith(next)).toBe(false);
});

describe("does not merge due to mismatched range", () => {
  const last = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  });
  const next = Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeC,
  });
  expect(last.mergesWith(next)).toBe(false);
});
