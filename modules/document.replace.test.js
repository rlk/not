import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { replace } from "./document.js";
import { Command } from "./operation.js";
import { Range } from "./range.js";
import { Point } from "./point.js";

const parser = new DOMParser();

const replaceTestCases = [
  {
    desc: "with an empty range", // THIS IS WRONG
    html: "JAN FEB MAR",
    want: "JAN FEB MAR",
    node: (document) => document.createTextNode("XYZ"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 3),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "with text and a range at the start of a text node",
    html: "JAN FEB MAR",
    want: "XYZ FEB MAR",
    node: (document) => document.createTextNode("XYZ"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "with text and a range in the middle of a text node",
    html: "JAN FEB MAR",
    want: "JAN XYZ MAR",
    node: (document) => document.createTextNode("XYZ"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 0, 7),
      ),
  },
  {
    desc: "with text and a range at the end of a text node",
    html: "JAN FEB MAR",
    want: "JAN FEB XYZ",
    node: (document) => document.createTextNode("XYZ"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 8),
        Point.fromQueryIndexOffset(document, "body", 0, 11),
      ),
  },
  {
    desc: "with text and a range at the start of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "XYZ<img><img><hr><hr>",
    node: (document) => document.createTextNode("XYZ"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "br"),
        Point.fromQuery(document, "body", "img"),
      ),
  },
  {
    desc: "with text and a range in the middle of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br>XYZ<hr><hr>",
    node: (document) => document.createTextNode("XYZ"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "img"),
        Point.fromQuery(document, "body", "hr"),
      ),
  },
  {
    desc: "with text and a range at the end of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img>XYZ",
    node: (document) => document.createTextNode("XYZ"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "hr"),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "with text and a range across 2 text nodes",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b>XYZ<i>R</i> APR",
    node: (document) => document.createTextNode("XYZ"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 1),
        Point.fromQueryIndexOffset(document, "i", 0, 2),
      ),
  },
];

// TODO: tests where the range is empty.
// TODO: tests where the replacement is an element.
// TODO: tests where the replacement is an element that requires collapse.

describe("document.replace", () => {
  replaceTestCases.forEach(({ desc, html, want, range, node }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`works ${desc}`, () => {
        replace(document, command, range(document), node(document));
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
