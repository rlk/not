// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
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

describe("Command", () => {
  it("creates Block mode", () => {
    const command = Command.createBlock(rangeA, (_) => rangeB);
    expect(command.getMode()).toBe(true);
    expect(command.getUndoRange()).toEqual(rangeA);
    expect(command.getUndoRange()).not.toBe(rangeA);
    expect(command.getRedoRange()).toEqual(rangeB);
    expect(command.getRedoRange()).not.toBe(rangeB);
  });

  it("creates Inline mode", () => {
    const command = Command.createInline(rangeA, (_) => rangeB);
    expect(command.getMode()).toBe(false);
    expect(command.getUndoRange()).toEqual(rangeA);
    expect(command.getUndoRange()).not.toBe(rangeA);
    expect(command.getRedoRange()).toEqual(rangeB);
    expect(command.getRedoRange()).not.toBe(rangeB);
  });

  it("merges", () => {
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
});

const operationCommandTestCases = [
  {
    desc: "append",
    html: "<p>JAN FEB</p>",
    want: "<p>JAN FEB MAR</p>",
    make: (document) =>
      (new Command()).append(
        document.querySelector("p"),
        document.createTextNode(" MAR"),
      ),
  },
  {
    desc: "insert",
    html: "<p><b>JAN</b><i>MAR</i></p>",
    want: "<p><b>JAN</b> FEB <i>MAR</i></p>",
    make: (document) =>
      (new Command()).insert(
        document.querySelector("p"),
        document.createTextNode(" FEB "),
        document.querySelector("i"),
      ),
  },
  {
    desc: "remove",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b></p>",
    make: (document) =>
      (new Command()).remove(
        document.querySelector("p"),
        document.querySelector("i"),
      ),
  },
  {
    desc: "replace",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b>MAR</p>",
    make: (document) =>
      (new Command()).replace(
        document.querySelector("p"),
        document.createTextNode("MAR"),
        document.querySelector("i"),
      ),
  },
  {
    desc: "assign",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      (new Command()).assign(
        document.querySelector("i").firstChild,
        "MAR",
      ),
  },
  {
    desc: "attribute",
    html: `<p><b>JAN</b><i class="a">FEB</i></p>`,
    want: `<p><b>JAN</b><i class="b">FEB</i></p>`,
    make: (document) =>
      (new Command()).attribute(
        document.querySelector("i"),
        "class",
        "b",
      ),
  },
  {
    desc: "sub",
    html: "<p>JAN FEB</p>",
    want: "<p>JAN FEB MAR APR</p>",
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
  },
];

describe("Command operations", () => {
  operationCommandTestCases.forEach(({ desc, html, want, make }) => {
    describe(desc, () => {
      let document;
      let operation;

      beforeAll(() => {
        document = parseDocument(html);
        operation = make(document);
      });

      it(`performs ${desc}`, () => {
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        operation.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        operation.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});

const mergesWithTestCases = [{
  desc: "true",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  }),
  want: true,
}, {
  desc: "false due to last length",
  last: Object.assign(new Command(), {
    operations: [
      { node: 1, oldValue: "JAN", newValue: "FEB" },
      { node: 1, oldValue: "FEB", newValue: "MAR" },
    ],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to next length",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [
      { node: 1, oldValue: "FEB", newValue: "MAR" },
      { node: 1, oldValue: "MAR", newValue: "APR" },
    ],
    undoRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to differing node",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 2, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to last name",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, name: "a", oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to next name",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, name: "b", oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to last newValue",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to next oldValue",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, newValue: "MAR" }],
    undoRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to differing value",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "MAR", newValue: "APR" }],
    undoRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to mismatched range",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    redoRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    undoRange: rangeC,
  }),
  want: false,
}];

describe("Command mergesWith", () => {
  mergesWithTestCases.forEach(({ desc, last, next, want }) => {
    it(desc, () => {
      expect(last.mergesWith(next)).toBe(want);
    });
  });
});
