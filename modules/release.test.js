// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { release } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range, toEqualRange } from "./range.js";

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

function testRelease(
  { assumeHTML, expectHTML, name, assumeRange, expectRange },
) {
  const document = parseDocument(assumeHTML);
  const range = assumeRange.in(document);
  const command = Command.createInline(
    range,
    (command) => release(document, command, range, name),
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

describe("with an empty range", () =>
  testRelease({
    assumeHTML: "JAN <b>FEB</b> MAR",
    expectHTML: "JAN <b>FEB</b> MAR",
    name: "B",
    assumeRange: Range.at("b").atText(2),
    expectRange: Range.at("b").atText(2),
  }));

describe("with an inner range", () =>
  testRelease({
    assumeHTML: "JAN <b>FEB</b> MAR",
    expectHTML: "JAN FEB MAR",
    name: "B",
    assumeRange: Range.at("b").atText(0).toText(3),
    expectRange: Range.at("body").atText(4).toText(7),
  }));

describe("with an outer range", () =>
  testRelease({
    assumeHTML: "JAN <b>FEB</b> MAR",
    expectHTML: "JAN FEB MAR",
    name: "B",
    assumeRange: Range.at("body").atText(4).to("body").toText(0, 2),
    expectRange: Range.at("body").atText(4).toText(7),
  }));

describe("with a parent range", () =>
  testRelease({
    assumeHTML: "JAN <b>FEB</b> MAR",
    expectHTML: "JAN FEB MAR",
    name: "B",
    assumeRange: Range.at("body > b").toNext(),
    expectRange: Range.at("body").atText(4).toText(7),
  }));

describe("with a styling element at the start", () =>
  testRelease({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "JAN <b>FEB MAR</b>",
    name: "B",
    assumeRange: Range.at("b").atText(0).toText(4),
    expectRange: Range.at("body").atText(0).toText(4),
  }));

describe("with a styling element in the middle", () =>
  testRelease({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN</b> FEB <b>MAR</b>",
    name: "B",
    assumeRange: Range.at("b").atText(3).toText(8),
    expectRange: Range.at("body").atText(0, 1).toText(5, 1),
  }));

describe("with a styling element at the end", () =>
  testRelease({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN FEB</b> MAR",
    name: "B",
    assumeRange: Range.at("b").atText(7).toText(11),
    expectRange: Range.at("body").atText(0, 1).toText(4, 1),
  }));

describe("spanning the start of a styling element", () =>
  testRelease({
    assumeHTML: "JAN <b>FEB MAR</b>",
    expectHTML: "JAN FEB <b>MAR</b>",
    name: "B",
    assumeRange: Range.at("body").atText(0).to("b").toText(4),
    expectRange: Range.at("body").atText(0).toText(8),
  }));

describe("spanning the end of a styling element", () =>
  testRelease({
    assumeHTML: "<b>JAN FEB</b> MAR",
    expectHTML: "<b>JAN</b> FEB MAR",
    name: "B",
    assumeRange: Range.at("b").atText(3).to("body").toText(4, 1),
    expectRange: Range.at("body").atText(0, 1).toText(8, 1),
  }));

describe("with an outer nested styling", () =>
  testRelease({
    assumeHTML: "<b><i>JAN FEB</i></b> <b><u>MAR APR</u></b>",
    expectHTML: "<b><i>JAN </i></b><i>FEB</i> <u>MAR</u><b><u> APR</u></b>",
    name: "B",
    assumeRange: Range.at("i").atText(4).to("u").toText(3),
    expectRange: Range.at("body > i").atText(0).to("body > u").toText(3),
  }));

describe("with an inner nested styling", () =>
  testRelease({
    assumeHTML: "<i><b>JAN FEB</b></i> <u><b>MAR APR</b></u>",
    expectHTML: "<i><b>JAN </b>FEB</i> <u>MAR<b> APR</b></u>",
    name: "B",
    assumeRange: Range.at("i > b").atText(4).to("u > b").toText(3),
    expectRange: Range.at("i").atText(0, 1).to("u").toText(3),
  }));
