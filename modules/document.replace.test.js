import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { replace } from "./document.js";
import { Command } from "./operation.js";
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
    desc: "with text and a range at the start of a text node",
    html: "JAN FEB MAR",
    want: "!!! FEB MAR",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "with text and a range in the middle of a text node",
    html: "JAN FEB MAR",
    want: "JAN !!! MAR",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 0, 7),
      ),
  },
  {
    desc: "with text and a range at the end of a text node",
    html: "JAN FEB MAR",
    want: "JAN FEB !!!",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 8),
        Point.fromQueryIndexOffset(document, "body", 0, 11),
      ),
  },
  {
    desc: "with text and a range at the start of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "!!!<img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "br"),
        Point.fromQuery(document, "body", "img"),
      ),
  },
  {
    desc: "with text and a range in the middle of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br>!!!<hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "img"),
        Point.fromQuery(document, "body", "hr"),
      ),
  },
  {
    desc: "with text and a range at the end of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img>!!!",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "hr"),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "with text and a range across 2 text nodes",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b>!!!<i>R</i> APR",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 1),
        Point.fromQueryIndexOffset(document, "i", 0, 2),
      ),
  },
  {
    desc: "with text and a point at the start of a text node",
    html: "JAN FEB MAR",
    want: "!!!JAN FEB MAR",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.at(Point.fromQueryIndexOffset(document, "body", 0, 0)),
  },
  {
    desc: "with text and a point in the middle of a text node",
    html: "JAN FEB MAR",
    want: "JAN !!!FEB MAR",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.at(Point.fromQueryIndexOffset(document, "body", 0, 4)),
  },
  {
    desc: "with text and a point at the end of a text node",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR!!!",
    node: (document) => document.createTextNode("!!!"),
    range: (document) =>
      Range.at(Point.fromQueryIndexOffset(document, "body", 0, 11)),
  },
  {
    desc: "with text and a point at the start of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "!!!<br><br><img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    range: (document) => Range.at(Point.fromQuery(document, "body", "br")),
  },
  {
    desc: "with text and a point in the middle of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br>!!!<img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    range: (document) => Range.at(Point.fromQuery(document, "body", "img")),
  },
  {
    desc: "with text and a point at the end of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><hr><hr>!!!",
    node: (document) => document.createTextNode("!!!"),
    range: (document) => Range.at(Point.fromQuery(document, "body", null)),
  },
  {
    desc: "with an element and a range at the start of a text node",
    html: "JAN FEB MAR",
    want: "<u>!!!</u> FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 0),
        Point.fromQueryIndexOffset(document, "body", 0, 3),
      ),
  },
  {
    desc: "with an element and a range in the middle of a text node",
    html: "JAN FEB MAR",
    want: "JAN <u>!!!</u> MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 4),
        Point.fromQueryIndexOffset(document, "body", 0, 7),
      ),
  },
  {
    desc: "with an element and a range at the end of a text node",
    html: "JAN FEB MAR",
    want: "JAN FEB <u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "body", 0, 8),
        Point.fromQueryIndexOffset(document, "body", 0, 11),
      ),
  },
  {
    desc: "with an element and a range at the start of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<u>!!!</u><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "br"),
        Point.fromQuery(document, "body", "img"),
      ),
  },
  {
    desc: "with an element and a range in the middle of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u>!!!</u><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "img"),
        Point.fromQuery(document, "body", "hr"),
      ),
  },
  {
    desc: "with an element and a range at the end of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.from(
        Point.fromQuery(document, "body", "hr"),
        Point.fromQuery(document, "body", null),
      ),
  },
  {
    desc: "with an element and a range across 2 text nodes",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><u>!!!</u><i>R</i> APR",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "b", 0, 1),
        Point.fromQueryIndexOffset(document, "i", 0, 2),
      ),
  },
  {
    desc: "with an element and a point at the start of a text node",
    html: "JAN FEB MAR",
    want: "<u>!!!</u>JAN FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.at(Point.fromQueryIndexOffset(document, "body", 0, 0)),
  },
  {
    desc: "with an element and a point in the middle of a text node",
    html: "JAN FEB MAR",
    want: "JAN <u>!!!</u>FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.at(Point.fromQueryIndexOffset(document, "body", 0, 4)),
  },
  {
    desc: "with an element and a point at the end of a text node",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR<u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) =>
      Range.at(Point.fromQueryIndexOffset(document, "body", 0, 11)),
  },
  {
    desc: "with an element and a point at the start of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<u>!!!</u><br><br><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) => Range.at(Point.fromQuery(document, "body", "br")),
  },
  {
    desc: "with an element and a point in the middle of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u>!!!</u><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) => Range.at(Point.fromQuery(document, "body", "img")),
  },
  {
    desc: "with an element and a point at the end of an element node",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><hr><hr><u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) => Range.at(Point.fromQuery(document, "body", null)),
  },
  {
    desc: "with an element collapsed at the start of an element node",
    html: "<u>JAN FEB</u>",
    want: "<u>!!!JAN FEB</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) => Range.at(Point.fromQuery(document, "body", "u")),
  },
  {
    desc: "with an element collapsed in the end of an element node",
    html: "<u>JAN FEB</u>",
    want: "<u>JAN FEB!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    range: (document) => Range.at(Point.fromQuery(document, "body", null)),
  },
];

describe("document.replace", () => {
  replaceTestCases.forEach(({ desc, html, want, range, node }) => {
    describe(desc, () => {
      let document;
      let command;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        command = new Command();
      });

      it(`performs ${desc}`, () => {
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
