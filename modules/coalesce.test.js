// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { exportForTesting } from "./change.js";
import { Command } from "./command.js";
import { nodeToString, setParser, parseDocument } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Point, toEqualPoint } from "./point.js";
import { Range, toEqualRange } from "./range.js";

const { coalesce } = exportForTesting;

setParser(new MockDOMParser());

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
    test: (document) => document.querySelector("b").childNodes.length === 1,
  },
  {
    desc: "with redundancy in middle",
    html: "JAN <b>FEB</b><b> MAR</b> APR",
    want: "JAN <b>FEB MAR</b> APR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  },
  {
    desc: "with redundancy at end",
    html: "JAN <b>FEB</b><b> MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  },
  {
    desc: "with 2 redundancies",
    html: "JAN <b>FEB</b><b> MAR</b><b> APR</b> MAY",
    want: "JAN <b>FEB MAR APR</b> MAY",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  },
  /*
  {
    desc: "empty",
    html: "<b></b>",
    want: "",
    node: (document) => document.body,
    test: (document) => document.body.childNodes.length === 0,
  },
  {
    desc: "empty at start",
    html: "<b></b> FEB MAR",
    want: " FEB MAR",
    node: (document) => document.body,
    test: (document) => document.body.childNodes.length === 1,
  },
  {
    desc: "empty in middle",
    html: "JAN <b></b> MAR",
    want: "JAN  MAR",
    node: (document) => document.body,
    test: (document) => document.body.childNodes.length === 1,
  },
  {
    desc: "empty at end",
    html: "JAN FEB <b></b>",
    want: "JAN FEB ",
    node: (document) => document.body,
    test: (document) => document.body.childNodes.length === 1,
  },
  */
  {
    desc: "with empty before",
    html: "JAN <b></b><b>FEB</b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  },
  {
    desc: "with empty after",
    html: "JAN <b>FEB</b><b></b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  },
];

describe("document.coalesce", () => {
  coalesceTestCases.forEach(({ desc, html, want, node, test }) => {
    describe(desc, () => {
      let document;
      let range;
      let command;

      beforeAll(() => {
        document = parseDocument(html);
        range = Range.at("body").in(document);
        command = Command.createInline(
          range,
          (command) => coalesce(command, node(document), range),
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
        console.log(nodeToString(document.body));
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
    assumeRange: Range.at("b + b").atText(1).to("body").toEnd(),
    expectRange: Range.at("b").atText(5).to("body").toEnd(),
  },
  {
    desc: "with selection end in a removed text node",
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    assumeRange: Range.at("body").to("b + b").toText(1),
    expectRange: Range.at("body").to("b").toText(5),
  },
  {
    desc: "with selection fully within a removed text node",
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    assumeRange: Range.at("b + b").atText(1).to("b + b").toText(2),
    expectRange: Range.at("b").atText(5).to("b").toText(6),
  },
  {
    desc: "with selection start in a removed element node",
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    assumeRange: Range.at("b + b > u + i").to("body").toEnd(),
    expectRange: Range.at("u + i + u + i").to("body").toEnd(),
  },
  {
    desc: "with selection end in a removed element node",
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    assumeRange: Range.at("b").to("b + b > u + i"),
    expectRange: Range.at("b").to("u + i + u + i"),
  },
  {
    desc: "with selection fully within in a removed element node",
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    assumeRange: Range.at("b + b > u").to("b + b > i"),
    expectRange: Range.at("u + i + u").to("u + i + u + i"),
  },
];

describe("coalesce", () => {
  coalesceSelectionTestCases.forEach(
    ({ desc, html, want, node, assumeRange, expectRange }) => {
      describe(desc, () => {
        let document;
        let range;
        let command;

        beforeAll(() => {
          document = parseDocument(html);
          range = assumeRange.in(document);
          command = Command.createInline(
            range,
            (command) => coalesce(command, node(document), range),
          );
        });

        it(`works ${desc}`, () => {
          expect(document.body.innerHTML).toEqual(want);
          expect(command.getRedoRange()).toEqualRange(expectRange.in(document));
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
