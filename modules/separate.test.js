// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { DOMParser } from "@b-fuze/deno-dom";

import { Command } from "./command.js";
import { exportForTesting } from "./change.js";
import { Range, toEqualRange } from "./range.js";
import { Point, toEqualPoint } from "./point.js";

const { separate } = exportForTesting;

const parser = new DOMParser();

expect.extend({
  toEqualRange,
  toEqualPoint,
});

const separateTestCases = [
  {
    desc: "bisect element at left",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", "u br"),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "bisect element in middle",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br></u><u><hr></u>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", "u hr"),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "bisect element at right",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", null),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect element A [ B ] C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "b", "b hr"),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect element A [ B ] _",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img><hr><hr></b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "b", null),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect element _ [ B ] C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b br"),
        Point.fromQuery(document, "b", "b hr"),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "trisect element _ [ B ] _",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b br"),
        Point.fromQuery(document, "b", null),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect element A [ _ ] _",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", null),
        Point.fromQuery(document, "b", null),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 2),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect element A [ _ ] C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img><hr><hr></b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "b", "b img"),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "trisect element _ [ _ ] C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "b", "b hr"),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "bisect text at left",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b><b> MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "bisect text in middle",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB</b><b> MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 4),
        Point.fromQueryIndexOffset(document, "b", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "bisect text at right",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 4),
        Point.fromQueryIndexOffset(document, "b", 0, 11),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect text A [ B ] C",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB</b><b> MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 4),
        Point.fromQueryIndexOffset(document, "b", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect text A [ B ] _",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 4),
        Point.fromQueryIndexOffset(document, "b", 0, 11),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect text _ [ B ] C",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b><b> MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "trisect text _ [ B ] _",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 0),
        Point.fromQueryIndexOffset(document, "b", 0, 11),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "trisect text A [ _ ] _",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 11),
        Point.fromQueryIndexOffset(document, "b", 0, 11),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "trisect text A [ _ ] C",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 4),
        Point.fromQueryIndexOffset(document, "b", 0, 4),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 1),
      ),
  },
  {
    desc: "trisect text _ [ _ ] C",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB</b><b> MAR</b>",
    base: (document) => document.body,
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 4),
        Point.fromQueryIndexOffset(document, "b", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
];

describe("document.separate", () => {
  separateTestCases.forEach(
    ({ desc, html, want, base, preRange, postRange }) => {
      describe(desc, () => {
        let document;
        let range;
        let command;

        beforeAll(() => {
          document = parser.parseFromString(html, "text/html");
          range = preRange(document);
          command = Command.createInline(
            range,
            (command) => separate(document, command, base(document), range),
          );
        });

        it(`performs ${desc}`, () => {
          expect(document.body.innerHTML).toEqual(want);
          expect(command.getPostRange()).toEqualRange(postRange(document));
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
