// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { capture } from "./change.js";
import { Command } from "./command.js";
import { Range } from "./range.js";
import { Point } from "./point.js";

const parser = new DOMParser();

const captureTestCases = [
  {
    desc: "with an empty range",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR",
    name: "U",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 3),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "within 1 text node at start",
    html: "JAN FEB MAR",
    want: "<u>JAN</u> FEB MAR",
    name: "U",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "within 1 text node in middle",
    html: "JAN FEB MAR",
    want: "JAN <u>FEB</u> MAR",
    name: "U",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 0, 7),
      ),
  },
  {
    desc: "within 1 text node at end",
    html: "JAN FEB MAR",
    want: "JAN FEB <u>MAR</u>",
    name: "U",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 8),
        Point.fromQueryIndexOffset(document, "body", 0, 11),
      ),
  },
  {
    desc: "within 1 element node at start",
    html: "<br><br><img><img><hr><hr>",
    want: "<u><br><br></u><img><img><hr><hr>",
    name: "U",
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "br"),
        Point.fromQuery(document, "body", "img"),
      ),
  },
  {
    desc: "within 1 element node in middle",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u><img><img></u><hr><hr>",
    name: "U",
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "img"),
        Point.fromQuery(document, "body", "hr"),
      ),
  },
  {
    desc: "within 1 element node at end",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><u><hr><hr></u>",
    name: "U",
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "hr"),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "across 2 text nodes",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><u><b>EB</b><i>MA</i></u><i>R</i> APR",
    name: "U",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 1),
        Point.fromQueryIndexOffset(document, "i", 0, 2),
      ),
  },
  {
    desc: "expand to the left",
    html: "<p>JAN <b>FEB</b> MAR</p>",
    want: "<p><b>JAN FEB</b> MAR</p>",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 2),
      ),
  },
  {
    desc: "expand to the right",
    html: "<p>JAN <b>FEB</b> MAR</p>",
    want: "<p>JAN <b>FEB MAR</b></p>",
    name: "B",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 2),
        Point.fromQueryIndexOffset(document, "p", 2, 4),
      ),
  },
];

describe("capture", () => {
  captureTestCases.forEach(({ desc, html, want, selection, name }) => {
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
          (command, _) => capture(document, command, range, name),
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
