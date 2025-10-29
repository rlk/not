import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { exportForTesting } from "./document.js";
import { Command } from "./operation.js";
import Range from "./range.js";
import Point from "./point.js";

const { isolate } = exportForTesting;

const parser = new DOMParser();

const isolateTestCases = [
  {
    desc: "bisect element at left",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", "u br"),
      ),
    value: (document) =>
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
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", "u hr"),
      ),
    value: (document) =>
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
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "u", null),
      ),
    value: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 0),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
  {
    desc: "trisect element A//",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", null),
        Point.fromQuery(document, "b", null),
      ),
    value: (document) =>
      Range.from(
        Point.fromQuery(document, "body", null),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "trisect element A/B/C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "b", "b img"),
        Point.fromQuery(document, "b", "b hr"),
      ),
    value: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "body", 1),
        Point.fromQueryIndex(document, "body", 2),
      ),
  },
];

describe("document.isolate", () => {
  isolateTestCases.forEach(({ desc, html, want, base, range, value }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        const got = isolate(document, command, base(document), range(document));
        expect(document.body.innerHTML).toEqual(want);
        expect(got.toString()).toBe(value(document).toString());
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
