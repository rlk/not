// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { replace } from "./change.js";
import { Command } from "./command.js";
import { Range } from "./range.js";
import { Point } from "./point.js";

const parser = new DOMParser();

function createTextElement(document, name, text) {
  const element = document.createElement(name);
  element.appendChild(document.createTextNode(text));
  return element;
}

const replaceTestCases = [
  {
    desc: "a point at the start of a text node with text",
    html: "JAN FEB MAR",
    want: "!!!JAN FEB MAR",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.of(Point.fromQueryIndexOffset(document, "body", 0, 0)),
  },
  {
    desc: "a point in the middle of a text node with text",
    html: "JAN FEB MAR",
    want: "JAN !!!FEB MAR",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.of(Point.fromQueryIndexOffset(document, "body", 0, 4)),
  },
  {
    desc: "a point at the end of a text node with text",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR!!!",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.of(Point.fromQueryIndexOffset(document, "body", 0, 11)),
  },
  {
    desc: "a point at the start of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "!!!<br><br><img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) => Range.of(Point.fromQuery(document, "body", "br")),
  },
  {
    desc: "a point in the middle of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br>!!!<img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) => Range.of(Point.fromQuery(document, "body", "img")),
  },
  {
    desc: "a point at the end of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><hr><hr>!!!",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) => Range.of(Point.fromQuery(document, "body", null)),
  },
  {
    desc: "a point at the start of a text node with an element",
    html: "JAN FEB MAR",
    want: "<u>!!!</u>JAN FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.of(Point.fromQueryIndexOffset(document, "body", 0, 0)),
  },
  {
    desc: "a point in the middle of a text node with an element",
    html: "JAN FEB MAR",
    want: "JAN <u>!!!</u>FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.of(Point.fromQueryIndexOffset(document, "body", 0, 4)),
  },
  {
    desc: "a point at the end of a text node with an element",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR<u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.of(Point.fromQueryIndexOffset(document, "body", 0, 11)),
  },
  {
    desc: "a point at the start of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<u>!!!</u><br><br><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) => Range.of(Point.fromQuery(document, "body", "br")),
  },
  {
    desc: "a point in the middle of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u>!!!</u><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) => Range.of(Point.fromQuery(document, "body", "img")),
  },
  {
    desc: "a point at the end of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><hr><hr><u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) => Range.of(Point.fromQuery(document, "body", null)),
  },
  {
    desc: "a range at the start of a text node with text",
    html: "JAN FEB MAR",
    want: "!!! FEB MAR",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "a range in the middle of a text node with text",
    html: "JAN FEB MAR",
    want: "JAN !!! MAR",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 0, 7),
      ),
  },
  {
    desc: "a range at the end of a text node with text",
    html: "JAN FEB MAR",
    want: "JAN FEB !!!",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 8),
        Point.fromQueryIndexOffset(document, "body", 0, 11),
      ),
  },
  {
    desc: "a range at the start of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "!!!<img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "br"),
        Point.fromQuery(document, "body", "img"),
      ),
  },
  {
    desc: "a range in the middle of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br>!!!<hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "img"),
        Point.fromQuery(document, "body", "hr"),
      ),
  },
  {
    desc: "a range at the end of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img>!!!",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "hr"),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "a range across 2 text nodes with text",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b>!!!<i>R</i> APR",
    node: (document) => document.createTextNode("!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 1),
        Point.fromQueryIndexOffset(document, "i", 0, 2),
      ),
  },
  {
    desc: "a range at the start of a text node with an element",
    html: "JAN FEB MAR",
    want: "<u>!!!</u> FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "a range in the middle of a text node with an element",
    html: "JAN FEB MAR",
    want: "JAN <u>!!!</u> MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 0, 7),
      ),
  },
  {
    desc: "a range at the end of a text node with an element",
    html: "JAN FEB MAR",
    want: "JAN FEB <u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 8),
        Point.fromQueryIndexOffset(document, "body", 0, 11),
      ),
  },
  {
    desc: "a range at the start of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<u>!!!</u><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "br"),
        Point.fromQuery(document, "body", "img"),
      ),
  },
  {
    desc: "a range in the middle of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u>!!!</u><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "img"),
        Point.fromQuery(document, "body", "hr"),
      ),
  },
  {
    desc: "a range at the end of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "hr"),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "a range across 2 text nodes with an element",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><u>!!!</u><i>R</i> APR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 1),
        Point.fromQueryIndexOffset(document, "i", 0, 2),
      ),
  },
  {
    desc: "causing collapse at the start of an element node",
    html: "<u>JAN FEB</u>",
    want: "<u>!!!JAN FEB</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) => Range.of(Point.fromQuery(document, "body", "u")),
  },
  {
    desc: "causing collapse in the end of an element node",
    html: "<u>JAN FEB</u>",
    want: "<u>JAN FEB!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: (document) => Range.of(Point.fromQuery(document, "body", null)),
  },
];

describe("replace", () => {
  replaceTestCases.forEach(({ desc, html, want, selection, node }) => {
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
          (command, _) => replace(document, command, range, node(document)),
        );
      });

      it(`replaces ${desc}`, () => {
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

const replaceWithNothingTestCases = [
  {
    desc: "a range at the start of a text node with nothing",
    html: "JAN FEB MAR",
    want: " FEB MAR",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "a range in the middle of a text node with nothing",
    html: "JAN FEB MAR",
    want: "JAN  MAR",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 0, 7),
      ),
  },
  {
    desc: "a range at the end of a text node with nothing",
    html: "JAN FEB MAR",
    want: "JAN FEB ",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 8),
        Point.fromQueryIndexOffset(document, "body", 0, 11),
      ),
  },
  {
    desc: "a range at the start of an element node with nothing",
    html: "<br><br><img><img><hr><hr>",
    want: "<img><img><hr><hr>",
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "br"),
        Point.fromQuery(document, "body", "img"),
      ),
  },
  {
    desc: "a range in the middle of an element node with nothing",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><hr><hr>",
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "img"),
        Point.fromQuery(document, "body", "hr"),
      ),
  },
  {
    desc: "a range at the end of an element node with nothing",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img>",
    selection: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "hr"),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "a range across 2 text nodes with nothing",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><i>R</i> APR",
    selection: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 1),
        Point.fromQueryIndexOffset(document, "i", 0, 2),
      ),
  },
];

describe("replace with null", () => {
  replaceWithNothingTestCases.forEach(({ desc, html, want, selection }) => {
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
          (command, _) => replace(document, command, range),
        );
      });

      it(`replaces ${desc}`, () => {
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
