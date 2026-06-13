// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { replace } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range } from "./range.js";

setParser(new MockDOMParser());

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
    selection: Range.at("body").atText(0),
  },
  {
    desc: "a point in the middle of a text node with text",
    html: "JAN FEB MAR",
    want: "JAN !!!FEB MAR",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("body").atText(4),
  },
  {
    desc: "a point at the end of a text node with text",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR!!!",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("body").atText(11),
  },
  {
    desc: "a point at the start of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "!!!<br><br><img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("br"),
  },
  {
    desc: "a point in the middle of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br>!!!<img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("img"),
  },
  {
    desc: "a point at the end of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><hr><hr>!!!",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("hr").atEnd(),
  },
  {
    desc: "a point at the start of a text node with an element",
    html: "JAN FEB MAR",
    want: "<u>!!!</u>JAN FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("body").atText(0),
  },
  {
    desc: "a point in the middle of a text node with an element",
    html: "JAN FEB MAR",
    want: "JAN <u>!!!</u>FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("body").atText(4),
  },
  {
    desc: "a point at the end of a text node with an element",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR<u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("body").atText(11),
  },
  {
    desc: "a point at the start of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<u>!!!</u><br><br><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("br"),
  },
  {
    desc: "a point in the middle of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u>!!!</u><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("img"),
  },
  {
    desc: "a point at the end of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><hr><hr><u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("hr").atEnd(),
  },
  {
    desc: "a range at the start of a text node with text",
    html: "JAN FEB MAR",
    want: "!!! FEB MAR",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("body").atText(0).toText(3),
  },
  {
    desc: "a range in the middle of a text node with text",
    html: "JAN FEB MAR",
    want: "JAN !!! MAR",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("body").atText(4).toText(7),
  },
  {
    desc: "a range at the end of a text node with text",
    html: "JAN FEB MAR",
    want: "JAN FEB !!!",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("body").atText(8).toText(11),
  },
  {
    desc: "a range at the start of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "!!!<img><img><hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("br").to("img"),
  },
  {
    desc: "a range in the middle of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br>!!!<hr><hr>",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("img").to("hr"),
  },
  {
    desc: "a range at the end of an element node with text",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img>!!!",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("hr").toEnd(),
  },
  {
    desc: "a range across 2 text nodes with text",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b>!!!<i>R</i> APR",
    node: (document) => document.createTextNode("!!!"),
    selection: Range.at("b").atText(1).to("i").toText(2),
  },
  {
    desc: "a range at the start of a text node with an element",
    html: "JAN FEB MAR",
    want: "<u>!!!</u> FEB MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("body").atText(0).toText(3),
  },
  {
    desc: "a range in the middle of a text node with an element",
    html: "JAN FEB MAR",
    want: "JAN <u>!!!</u> MAR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("body").atText(4).toText(7),
  },
  {
    desc: "a range at the end of a text node with an element",
    html: "JAN FEB MAR",
    want: "JAN FEB <u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("body").atText(8).toText(11),
  },
  {
    desc: "a range at the start of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<u>!!!</u><img><img><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("br").to("img"),
  },
  {
    desc: "a range in the middle of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u>!!!</u><hr><hr>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("img").to("hr"),
  },
  {
    desc: "a range at the end of an element node with an element",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><u>!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("hr").toEnd(),
  },
  {
    desc: "a range across 2 text nodes with an element",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><u>!!!</u><i>R</i> APR",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("b").atText(1).to("i").toText(2),
  },
  {
    desc: "causing collapse at the start of an element node",
    html: "<u>JAN FEB</u>",
    want: "<u>!!!JAN FEB</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("u"),
  },
  {
    desc: "causing collapse in the end of an element node",
    html: "<u>JAN FEB</u>",
    want: "<u>JAN FEB!!!</u>",
    node: (document) => createTextElement(document, "U", "!!!"),
    selection: Range.at("u").atEnd(),
  },
];

describe("replace", () => {
  replaceTestCases.forEach(({ desc, html, want, selection, node }) => {
    describe(desc, () => {
      let document;
      let range;
      let command;

      beforeAll(() => {
        document = parseDocument(html);
        range = selection.in(document);
        command = Command.createInline(
          range,
          (command) => replace(document, command, range, node(document)),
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
    selection: Range.at("body").atText(0).toText(3),
  },
  {
    desc: "a range in the middle of a text node with nothing",
    html: "JAN FEB MAR",
    want: "JAN  MAR",
    selection: Range.at("body").atText(4).toText(7),
  },
  {
    desc: "a range at the end of a text node with nothing",
    html: "JAN FEB MAR",
    want: "JAN FEB ",
    selection: Range.at("body").atText(8).toText(11),
  },
  {
    desc: "a range at the start of an element node with nothing",
    html: "<br><br><img><img><hr><hr>",
    want: "<img><img><hr><hr>",
    selection: Range.at("br").to("img"),
  },
  {
    desc: "a range in the middle of an element node with nothing",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><hr><hr>",
    selection: Range.at("img").to("hr"),
  },
  {
    desc: "a range at the end of an element node with nothing",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img>",
    selection: Range.at("hr").toEnd(),
  },
  {
    desc: "a range across 2 text nodes with nothing",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><i>R</i> APR",
    selection: Range.at("b").atText(1).to("i").toText(2),
  },
  // {
  //   desc: "a range equalling an element with nothing",
  //   html: "JAN <b>FEB</b><i>MAR</i> APR",
  //   want: "JAN <i>MAR</i> APR",
  //   selection: Range.at("b").atText(0).to("b").toText(3),
  //   // expectRange: Range.at("i").atText(0).to("i").toText(3)
  // },
];

describe("replace with null", () => {
  replaceWithNothingTestCases.forEach(({ desc, html, want, selection }) => {
    describe(desc, () => {
      let document;
      let range;
      let command;

      beforeAll(() => {
        document = parseDocument(html);
        range = selection.in(document);
        command = Command.createInline(
          range,
          (command) => replace(document, command, range),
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
