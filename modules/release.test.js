// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { release } from "./change.js";
import { Command } from "./command.js";
import { Range } from "./range.js";
import { Point } from "./point.js";

const parser = new DOMParser();

const releaseTestCases = [
  {
    desc: "with an empty range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN <b>FEB</b> MAR",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 2),
        Point.fromQueryIndexOffset(document, "b", 0, 2),
      ),
  },
  {
    desc: "with an inner range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 3),
      ),
  },
  {
    desc: "with an outer range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 2, 0),
      ),
  },
  {
    desc: "with a parent range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "with a styling element at the start",
    html: "<b>JAN FEB MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 4),
      ),
  },
  {
    desc: "with a styling element in the middle",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN</b> FEB <b>MAR</b>",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 3),
        Point.fromQueryIndexOffset(document, "b", 0, 8),
      ),
  },
  {
    desc: "with a styling element at the end",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b> MAR",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 7),
        Point.fromQueryIndexOffset(document, "b", 0, 11),
      ),
  },
  {
    desc: "spanning the start of a styling element",
    html: "JAN <b>FEB MAR</b>",
    want: "JAN FEB <b>MAR</b>",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 4),
      ),
  },
  {
    desc: "spanning the end of a styling element",
    html: "<b>JAN FEB</b> MAR",
    want: "<b>JAN</b> FEB MAR",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 3),
        Point.fromQueryIndexOffset(document, "body", 1, 4),
      ),
  },
  {
    desc: "with an outer nested styling",
    html: "<b><i>JAN FEB</i></b> <b><u>MAR APR</u></b>",
    want: "<b><i>JAN </i></b><i>FEB</i> <u>MAR</u><b><u> APR</u></b>",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "i", 0, 4),
        Point.fromQueryIndexOffset(document, "u", 0, 3),
      ),
  },
  {
    desc: "with an inner nested styling",
    html: "<i><b>JAN FEB</b></i> <u><b>MAR APR</b></u>",
    want: "<i><b>JAN </b>FEB</i> <u>MAR<b> APR</b></u>",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "i b", 0, 4),
        Point.fromQueryIndexOffset(document, "u b", 0, 3),
      ),
  },
];

describe("release", () => {
  releaseTestCases.forEach(({ desc, html, want, selection, name }) => {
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
          (command, _) => release(document, command, range, name),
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
    });
  });
});
