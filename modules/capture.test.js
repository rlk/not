// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { capture } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range, toEqualRange } from "./range.js";

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

function testCapture(
  { assumeHTML, expectHTML, selector, name, assumeRange, expectRange },
) {
  const document = parseDocument(assumeHTML);
  const range = assumeRange.in(document);
  const command = Command.createInline(
    range,
    (command) => capture(document, command, range, name, selector),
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

// describe("capture with an empty range", () =>
//   testCapture({
//     assumeHTML: "JAN FEB MAR",
//     expectHTML: "JAN FEB MAR",
//     selector: undefined,
//     name: "U",
//     assumeRange: Range.at("body").atText(3),
//     expectRange: Range.at("body").atText(3),
//   }));

  describe("capture within 1 text node at start", () =>
  testCapture({
    assumeHTML: "JAN FEB MAR",
    expectHTML: "<u>JAN</u> FEB MAR",
    selector: undefined,
    name: "U",
    assumeRange: Range.at("body").atText(0).toText(3),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("capture within 1 text node in middle", () =>
  testCapture({
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN <u>FEB</u> MAR",
    selector: undefined,
    name: "U",
    assumeRange: Range.at("body").atText(4).toText(7),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("capture within 1 text node at end", () =>
  testCapture({
    assumeHTML: "JAN FEB MAR",
    expectHTML: "JAN FEB <u>MAR</u>",
    selector: undefined,
    name: "U",
    assumeRange: Range.at("body").atText(8).toText(11),
    expectRange: Range.at("u").atText(0).toText(3),
  }));

describe("capture within 1 element node at start", () =>
  testCapture({
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<u><br><br></u><img><img><hr><hr>",
    selector: undefined,
    name: "U",
    assumeRange: Range.at("br").to("img"),
    expectRange: Range.at("br").toEnd(),
  }));

describe("capture within 1 element node in middle", () =>
  testCapture({
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><u><img><img></u><hr><hr>",
    selector: undefined,
    name: "U",
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("img").toEnd(),
  }));

describe("capture within 1 element node at end", () =>
  testCapture({
    assumeHTML: "<br><br><img><img><hr><hr>",
    expectHTML: "<br><br><img><img><u><hr><hr></u>",
    selector: undefined,
    name: "U",
    assumeRange: Range.at("hr").toEnd(),
    expectRange: Range.at("hr").toEnd(),
  }));

describe("capture across 2 text nodes", () =>
  testCapture({
    assumeHTML: "JAN <b>FEB</b><i>MAR</i> APR",
    expectHTML: "JAN <b>F</b><u><b>EB</b><i>MA</i></u><i>R</i> APR",
    selector: undefined,
    name: "U",
    assumeRange: Range.at("b").atText(1).to("i").toText(2),
    expectRange: Range.at("u b").atText(0).to("i").toText(2),
  }));

describe("capture expand to the left", () =>
  testCapture({
    assumeHTML: "<p>JAN <b>FEB</b> MAR</p>",
    expectHTML: "<p><b>JAN FEB</b> MAR</p>",
    selector: undefined,
    name: "B",
    assumeRange: Range.at("p").atText(0).to("b").toText(2),
    expectRange: Range.at("b").atText(0).toText(6),
  }));

describe("capture expand to the right", () =>
  testCapture({
    assumeHTML: "<p>JAN <b>FEB</b> MAR</p>",
    expectHTML: "<p>JAN <b>FEB MAR</b></p>",
    selector: undefined,
    name: "B",
    assumeRange: Range.at("b").atText(2).to("p").toText(4, 2),
    expectRange: Range.at("b").atText(2).toText(7),
  }));

describe("capture base common", () =>
  testCapture({
    assumeHTML: "<p><b><i>JAN</i></b></p>",
    expectHTML: "<p><b><i>J<u>A</u>N</i></b></p>",
    selector: undefined,
    name: "U",
    assumeRange: Range.at("i").atText(1).toText(2),
    expectRange: Range.at("b i u").atText(0).toText(1),
  }));

describe("capture base 1", () =>
  testCapture({
    assumeHTML: "<p><b><i>JAN</i></b></p>",
    expectHTML: "<p><b><i>J<u>A</u>N</i></b></p>",
    selector: "I",
    name: "U",
    assumeRange: Range.at("i").atText(1).toText(2),
    expectRange: Range.at("b i u").atText(0).toText(1),
  }));

describe("capture base 2", () =>
  testCapture({
    assumeHTML: "<p><b><i>JAN</i></b></p>",
    expectHTML: "<p><b><i>J</i><u><i>A</i></u><i>N</i></b></p>",
    selector: "B",
    name: "U",
    assumeRange: Range.at("i").atText(1).toText(2),
    expectRange: Range.at("b u i").atText(0).toText(1),
  }));

describe("capture base 3", () =>
  testCapture({
    assumeHTML: "<p><b><i>JAN</i></b></p>",
    expectHTML: "<p><b><i>J</i></b><u><b><i>A</i></b></u><b><i>N</i></b></p>",
    selector: "P",
    name: "U",
    assumeRange: Range.at("i").atText(1).toText(2),
    expectRange: Range.at("u b i").atText(0).toText(1),
  }));

describe("capture with attribute", () =>
  testCapture({
    assumeHTML: `<a href="url">JAN</a>`,
    expectHTML:
      `<a href="url">J</a><i><a href="url">A</a></i><a href="url">N</a>`,
    selector: "BODY",
    name: "I",
    assumeRange: Range.at("a").atText(1).toText(2),
    expectRange: Range.at("i a").atText(0).toText(1),
  }));
