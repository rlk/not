// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { exportForTesting } from "./change.js";
import { Command } from "./command.js";
import { Range, toEqualRange } from "./range.js";
import { Point, toEqualPoint } from "./point.js";

const { coalesce } = exportForTesting;

const parser = new DOMParser();

expect.extend({
  toEqualRange,
  toEqualPoint,
});

const coalesceTestCases = [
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

describe("document.coalesce", () => {
  coalesceTestCases.forEach(({ desc, html, want, node, test }) => {
    describe(desc, () => {
      let document;
      let range;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        range = Range.of(Point.fromQuery(document, "body", null));
        command = Command.create(
          false,
          range,
          (command, _) => coalesce(command, node(document), range),
        );
      });

      it(`works ${desc}`, () => {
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

const coalesceSelectionTestCases = [
  {
    desc: "with selection start in a removed text node",
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b + b", 0, 1),
        Point.fromQuery(document, "body", null),
      ),
    result: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 5),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "with selection end in a removed text node",
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    selection: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndexOffset(document, "b + b", 0, 1),
      ),
    result: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndexOffset(document, "b", 0, 5),
      ),
  },
  {
    desc: "with selection fully within a removed text node",
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b + b", 0, 1),
        Point.fromQueryIndexOffset(document, "b + b", 0, 2),
      ),
    result: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 5),
        Point.fromQueryIndexOffset(document, "b", 0, 6),
      ),
  },
  {
    desc: "with selection start in a removed element node",
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    selection: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "b + b", 1),
        Point.fromQuery(document, "body", null),
      ),
    result: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "b", 3),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "with selection end in a removed element node",
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    selection: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "b + b", 1),
      ),
    result: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "b", 3),
      ),
  },
  {
    desc: "with selection fully within in a removed element node",
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    selection: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "b + b", 0),
        Point.fromQueryIndex(document, "b + b", 1),
      ),
    result: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "b", 2),
        Point.fromQueryIndex(document, "b", 3),
      ),
  },
];

describe("coalesce", () => {
  coalesceSelectionTestCases.forEach(
    ({ desc, html, want, node, selection, result }) => {
      describe(desc, () => {
        let document;
        let range;
        let command;

        beforeAll(() => {
          document = parser.parseFromString(html, "text/html");
          range = selection(document);
          command = Command.create(
            false,
            range,
            (command, _) => coalesce(command, node(document), range),
          );
        });

        it(`works ${desc}`, () => {
          expect(document.body.innerHTML).toEqual(want);
          expect(command.afterRange).toEqualRange(result(document));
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
    },
  );
});
