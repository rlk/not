// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { replace } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range, toEqualRange } from "./range.js";

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

function createTextElement(document, name, text) {
  const element = document.createElement(name);
  element.appendChild(document.createTextNode(text));
  return element;
}

function testReplace(
  { node, assumeHTML, expectHTML, assumeRange, expectRange },
) {
  const document = parseDocument(assumeHTML);
  const range = assumeRange.in(document);
  const command = Command.createInline(
    range,
    (command) => replace(document, command, range, ...node(document)),
  );

  it("works", () => {
    expect(document.body.innerHTML).toEqual(expectHTML);
    expect(command.getRedoRange()).toEqualRange(expectRange.in(document));
  });

  it("reverts", () => {
    command.undo();
    expect(document.body.innerHTML).toEqual(assumeHTML);
    expect(command.getUndoRange()).toEqualRange(assumeRange.in(document));
  });

  it("repeats", () => {
    command.do();
    expect(document.body.innerHTML).toEqual(expectHTML);
    expect(command.getRedoRange()).toEqualRange(expectRange.in(document));
  });
}

describe("replacing a point at the start of a text node with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "!!!JAN FEB MAR",
    assumeRange: Range.at("body").atText(0),
    expectRange: Range.at("body").atText(0).toText(3),
  }));

describe("replacing a point in the middle of a text node with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN !!!FEB MAR",
    assumeRange: Range.at("body").atText(4),
    expectRange: Range.at("body").atText(4).toText(7),
  }));

describe("replacing a point in the middle of a text node with texts", () =>
  testReplace({
    node: (document) => [
      document.createTextNode("!!!"),
      document.createTextNode("???"),
    ],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN !!!???FEB MAR",
    assumeRange: Range.at("body").atText(4),
    expectRange: Range.at("body").atText(4).toText(10),
  }));

describe("replacing a point at the end of a text node with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN FEB MAR!!!",
    assumeRange: Range.at("body").atText(11),
    expectRange: Range.at("body").atText(11).toText(14),
  }));

describe("replacing a point at the start of an element with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "!!!<br><br><img><img><hr><hr>",
    assumeRange: Range.at("br"),
    expectRange: Range.at("body").atText(0, 0).toText(3, 0),
  }));

describe("replacing a point in the middle of an element with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br>!!!<img><img><hr><hr>",
    assumeRange: Range.at("img"),
    expectRange: Range.at("body").atText(0, 2).toText(3, 2),
  }));

describe("replacing a point in the middle of an element with texts", () =>
  testReplace({
    node: (document) => [
      document.createTextNode("!!!"),
      document.createTextNode("???"),
    ],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br>!!!???<img><img><hr><hr>",
    assumeRange: Range.at("img"),
    expectRange: Range.at("body").atText(0, 2).toText(6, 2),
  }));

describe("replacing a point at the end of an element with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><img><img><hr><hr>!!!",
    assumeRange: Range.at("hr").atEnd(),
    expectRange: Range.at("body").atText(0, 6).toText(3, 6),
  }));

describe("replacing a point at the start of a text node with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "<u>!!!</u>JAN FEB MAR",
    assumeRange: Range.at("body").atText(0),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a point in the middle of a text node with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN <u>!!!</u>FEB MAR",
    assumeRange: Range.at("body").atText(4),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a point in the middle of a text node with elements", () =>
  testReplace({
    node: (document) => [
      createTextElement(document, "U", "!!!"),
      createTextElement(document, "I", "???"),
    ],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN <u>!!!</u><i>???</i>FEB MAR",
    assumeRange: Range.at("body").atText(4),
    expectRange: Range.at("u").atText(0).to("i").toText(3),
  }));

describe("replacing a point at the end of a text node with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN FEB MAR<u>!!!</u>",
    assumeRange: Range.at("body").atText(11),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a point at the start of an element with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<u>!!!</u><br><br><img><img><hr><hr>",
    assumeRange: Range.at("br"),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a point in the middle of an element with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><u>!!!</u><img><img><hr><hr>",
    assumeRange: Range.at("img"),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a point in the middle of an element with elements", () =>
  testReplace({
    node: (document) => [
      createTextElement(document, "U", "!!!"),
      createTextElement(document, "i", "???"),
    ],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><u>!!!</u><i>???</i><img><img><hr><hr>",
    assumeRange: Range.at("img"),
    expectRange: Range.at("u").atText(0).to("i").toText(3),
  }));

describe("replacing a point at the end of an element with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><img><img><hr><hr><u>!!!</u>",
    assumeRange: Range.at("hr").atEnd(),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a range at the start of a text node with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "!!! FEB MAR",
    assumeRange: Range.at("body").atText(0).toText(3),
    expectRange: Range.at("body").atText(0).toText(3),
  }));

describe("replacing a range in the middle of a text node with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN !!! MAR",
    assumeRange: Range.at("body").atText(4).toText(7),
    expectRange: Range.at("body").atText(4).toText(7),
  }));

describe("replacing a range in the middle of a text node with texts", () =>
  testReplace({
    node: (document) => [
      document.createTextNode("!!!"),
      document.createTextNode("???"),
    ],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN !!!??? MAR",
    assumeRange: Range.at("body").atText(4).toText(7),
    expectRange: Range.at("body").atText(4).toText(10),
  }));

describe("replacing a range at the end of a text node with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN FEB !!!",
    assumeRange: Range.at("body").atText(8).toText(11),
    expectRange: Range.at("body").atText(8).toText(11),
  }));

describe("replacing a range at the start of an element with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "!!!<img><img><hr><hr>",
    assumeRange: Range.at("br").to("img"),
    expectRange: Range.at("body").atText(0, 0).toText(3, 0),
  }));

describe("replacing a range in the middle of an element with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br>!!!<hr><hr>",
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("body").atText(0, 2).toText(3, 2),
  }));

describe("replacing a range in the middle of an element with texts", () =>
  testReplace({
    node: (document) => [
      document.createTextNode("!!!"),
      document.createTextNode("???"),
    ],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br>!!!???<hr><hr>",
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("body").atText(0, 2).toText(6, 2),
  }));

describe("replacing a range at the end of an element with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><img><img>!!!",
    assumeRange: Range.at("hr").toEnd(),
    expectRange: Range.at("body").atText(0, 4).toText(3, 4),
  }));

describe("replacing a range across 2 text nodes with text", () =>
  testReplace({
    node: (document) => [document.createTextNode("!!!")],
    assumeHTML: "JAN <b>FEB</b><i>MAR</i> APR",
    expectHTML: "JAN <b>F</b>!!!<i>R</i> APR",
    assumeRange: Range.at("b").atText(1).to("i").toText(2),
    expectRange: Range.at("body").atText(0, 2).toText(3, 2),
  }));

describe("replacing a range at the start of a text node with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "<u>!!!</u> FEB MAR",
    assumeRange: Range.at("body").atText(0).toText(3),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a range in the middle of a text node with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN <u>!!!</u> MAR",
    assumeRange: Range.at("body").atText(4).toText(7),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a range in the middle of a text node with elements", () =>
  testReplace({
    node: (document) => [
      createTextElement(document, "U", "!!!"),
      createTextElement(document, "I", "???"),
    ],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN <u>!!!</u><i>???</i> MAR",
    assumeRange: Range.at("body").atText(4).toText(7),
    expectRange: Range.at("u").atText(0).to("i").toText(3),
  }));

describe("replacing a range at the end of a text node with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN FEB <u>!!!</u>",
    assumeRange: Range.at("body").atText(8).toText(11),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a range at the start of an element with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<u>!!!</u><img><img><hr><hr>",
    assumeRange: Range.at("br").to("img"),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a range in the middle of an element with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><u>!!!</u><hr><hr>",
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a range in the middle of an element with elements", () =>
  testReplace({
    node: (document) => [
      createTextElement(document, "U", "!!!"),
      createTextElement(document, "I", "???"),
    ],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><u>!!!</u><i>???</i><hr><hr>",
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("u").atText(0).to("i").toText(3),
  }));

describe("replacing a range at the end of an element with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><img><img><u>!!!</u>",
    assumeRange: Range.at("hr").toEnd(),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing a range across 2 text nodes with an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "JAN <b>FEB</b><i>MAR</i> APR",
    expectHTML: "JAN <b>F</b><u>!!!</u><i>R</i> APR",
    assumeRange: Range.at("b").atText(1).to("i").toText(2),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing with collapse at the start of an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "<u>JAN FEB</u>",
    expectHTML: "<u>!!!JAN FEB</u>",
    assumeRange: Range.at("u"),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("replacing with collapse in the end of an element", () =>
  testReplace({
    node: (document) => [createTextElement(document, "U", "!!!")],
    assumeHTML: "<u>JAN FEB</u>",
    expectHTML: "<u>JAN FEB!!!</u>",
    assumeRange: Range.at("u").atEnd(),
    expectRange: Range.at("u").atText(7).toText(10),
  }));

describe("replacing a range at the start of a text node with nothing", () =>
  testReplace({
    node: (_) => [],
    assumeHTML: "JAN FEB MAR",
    expectHTML: " FEB MAR",
    assumeRange: Range.at("body").atText(0).toText(3),
    expectRange: Range.at("body").atText(0),
  }));

describe("replacing a range in the middle of a text node with nothing", () =>
  testReplace({
    node: (_) => [],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN  MAR",
    assumeRange: Range.at("body").atText(4).toText(7),
    expectRange: Range.at("body").atText(4),
  }));

describe("replacing a range at the end of a text node with nothing", () =>
  testReplace({
    node: (_) => [],
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN FEB ",
    assumeRange: Range.at("body").atText(8).toText(11),
    expectRange: Range.at("body").atText(8),
  }));

describe("replacing a range at the start of an element with nothing", () =>
  testReplace({
    node: (_) => [],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<img><img><hr><hr>",
    assumeRange: Range.at("br").to("img"),
    expectRange: Range.at("img"),
  }));

describe("replacing a range in the middle of an element with nothing", () =>
  testReplace({
    node: (_) => [],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><hr><hr>",
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("hr"),
  }));

describe("replacing a range at the end of an element with nothing", () =>
  testReplace({
    node: (_) => [],
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><img><img>",
    assumeRange: Range.at("hr").toEnd(),
    expectRange: Range.at("img").atEnd(),
  }));

describe("replacing a range across 2 text nodes with nothing", () =>
  testReplace({
    node: (_) => [],
    assumeHTML: "JAN <b>FEB</b><i>MAR</i> APR",
    expectHTML: "JAN <b>F</b><i>R</i> APR",
    assumeRange: Range.at("b").atText(1).to("i").toText(2),
    expectRange: Range.at("i"),
  }));

describe("replacing a range equalling an element with nothing", () =>
  testReplace({
    node: (_) => [],
    assumeHTML: "JAN <b>FEB</b><i>MAR</i> APR",
    expectHTML: "JAN <i>MAR</i> APR",
    assumeRange: Range.at("b").atText(0).to("b").toText(3),
    expectRange: Range.at("i").atText(0),
  }));
