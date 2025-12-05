// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Command } from "./command.js";
import { Range } from "./range.js";
import { Point } from "./point.js";

const parser = new DOMParser();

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
    desc: "rename",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b><u>FEB</u></p>",
    make: (document) =>
      (new Command()).rename(
        document.querySelector("i"),
        "u",
      ),
  },
];

describe("Command", () => {
  operationCommandTestCases.forEach(({ desc, html, want, make }) => {
    describe(desc, () => {
      let document;
      let operation;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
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

const point0 = Point.of({ nodeType: 3 }, 0);
const point3 = Point.of({ nodeType: 3 }, 3);
const point6 = Point.of({ nodeType: 3 }, 6);
const point9 = Point.of({ nodeType: 3 }, 9);

const rangeA = Range.from(point0, point3);
const rangeB = Range.from(point3, point6);
const rangeC = Range.from(point6, point9);

const mergesWithTestCases = [{
  desc: "true",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    afterRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    beforeRange: rangeB,
  }),
  want: true,
}, {
  desc: "false due to last length",
  last: Object.assign(new Command(), {
    operations: [
      { node: 1, oldValue: "JAN", newValue: "FEB" },
      { node: 1, oldValue: "FEB", newValue: "MAR" },
    ],
    afterRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    beforeRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to next length",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    afterRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [
      { node: 1, oldValue: "FEB", newValue: "MAR" },
      { node: 1, oldValue: "MAR", newValue: "APR" },
    ],
    beforeRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to differing node",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    afterRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 2, oldValue: "FEB", newValue: "MAR" }],
    beforeRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to last newValue",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN" }],
    afterRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    beforeRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to next oldValue",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    afterRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, newValue: "MAR" }],
    beforeRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to differing value",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    afterRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "MAR", newValue: "APR" }],
    beforeRange: rangeB,
  }),
  want: false,
}, {
  desc: "false due to mismatched range",
  last: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "JAN", newValue: "FEB" }],
    afterRange: rangeA,
  }),
  next: Object.assign(new Command(), {
    operations: [{ node: 1, oldValue: "FEB", newValue: "MAR" }],
    beforeRange: rangeC,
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
