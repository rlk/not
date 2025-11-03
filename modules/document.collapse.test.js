import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { exportForTesting } from "./document.js";
import { Command } from "./operation.js";
import { Range, toEqualRange } from "./range.js";
import { Point, toEqualPoint } from "./point.js";

const { coalesce, collapse } = exportForTesting;

const parser = new DOMParser();

expect.extend({
  toEqualRange,
  toEqualPoint,
});

const collapseTestCases = [
  {
    desc: "with redundancy at start",
    html: "<b>JAN </b><b>FEB</b> MAR",
    want: "<b>JAN FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with redundancy in middle",
    html: "JAN <b>FEB</b><b> MAR</b> APR",
    want: "JAN <b>FEB MAR</b> APR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with redundancy at end",
    html: "JAN <b>FEB</b><b> MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with 2 redundancies",
    html: "JAN <b>FEB</b><b> MAR</b><b> APR</b> MAY",
    want: "JAN <b>FEB MAR APR</b> MAY",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with empty before",
    html: "JAN <b></b><b>FEB</b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
  {
    desc: "with empty after",
    html: "JAN <b>FEB</b><b></b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length == 1,
  },
];

describe("document.collapse", () => {
  collapseTestCases.forEach(({ desc, html, want, node, test }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        collapse(command, node(document));
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`passes ${desc}`, () => {
        expect(test(document)).toBeTruthy();
      });
    });
  });
});

const coalesceTestCases = [
  {
    desc: "with range begin in a removed text node",
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    range: (document) => Range.from(
      Point.fromQueryIndexOffset(document, "b + b", 0, 1),
      Point.fromQuery(document, "body", null),
    ),
    result: (document) => Range.from(
      Point.fromQueryIndexOffset(document, "b", 0, 5),
      Point.fromQuery(document, "body", null),
    ),
  },
  {
    desc: "with range end in a removed text node",
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    range: (document) => Range.from(
      Point.fromQueryIndex(document, "body", 0),
      Point.fromQueryIndexOffset(document, "b + b", 0, 1),
    ),
    result: (document) => Range.from(
      Point.fromQueryIndex(document, "body", 0),
      Point.fromQueryIndexOffset(document, "b", 0, 5),
    ),
  },
];

describe("document.coalesce", () => {
  coalesceTestCases.forEach(({ desc, html, want, node, range, result }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        const select = coalesce(command, node(document), range(document));
        expect(document.body.innerHTML).toEqual(want);
        expect(select).toEqualRange(result(document));
      });

      it(`reverts ${desc}`, () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});
