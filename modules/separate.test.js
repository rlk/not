// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { exportForTesting } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range, toEqualRange } from "./range.js";

const { separate } = exportForTesting;

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

function testSeparate(
  { assumeHTML, expectHTML, base, assumeRange, expectRange },
) {
  const document = parseDocument(assumeHTML);
  const range = assumeRange.in(document);
  const command = Command.createInline(
    range,
    (command) => separate(document, command, base(document), range),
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

describe("bisect element at left", () =>
  testSeparate({
    assumeHTML: "<b><img></b><u><br><hr></u>",
    expectHTML: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    assumeRange: Range.at("img").to("br"),
    expectRange: Range.at("b").toNext(),
  }));

describe("bisect element in middle", () =>
  testSeparate({
    assumeHTML: "<b><img></b><u><br><hr></u>",
    expectHTML: "<b><img></b><u><br></u><u><hr></u>",
    base: (document) => document.body,
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("b").toNext().toNext(),
  }));

describe("bisect element at right", () =>
  testSeparate({
    assumeHTML: "<b><img></b><u><br><hr></u>",
    expectHTML: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    assumeRange: Range.at("img").to("hr").toEnd(),
    expectRange: Range.at("b").toEnd(),
  }));

describe("trisect element A [ B ] C", () =>
  testSeparate({
    assumeHTML: "<b><br><br><img><img><hr><hr></b>",
    expectHTML: "<b><br><br></b><b><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("b").atNext().toNext(),
  }));

describe("trisect element A [ B ] _", () =>
  testSeparate({
    assumeHTML: "<b><br><br><img><img><hr><hr></b>",
    expectHTML: "<b><br><br></b><b><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("img").toEnd(),
    expectRange: Range.at("b").atNext().toEnd(),
  }));

describe("trisect element _ [ B ] C", () =>
  testSeparate({
    assumeHTML: "<b><br><br><img><img><hr><hr></b>",
    expectHTML: "<b><br><br><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("br").to("hr"),
    expectRange: Range.at("b").toNext(),
  }));

describe("trisect element _ [ B ] _", () =>
  testSeparate({
    assumeHTML: "<b><br><br><img><img><hr><hr></b>",
    expectHTML: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("br").toEnd(),
    expectRange: Range.at("b").toEnd(),
  }));

describe("trisect element A [ _ ] _", () =>
  testSeparate({
    assumeHTML: "<b><br><br><img><img><hr><hr></b>",
    expectHTML: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("hr").atEnd(),
    expectRange: Range.at("b").atEnd(),
  }));

describe("trisect element A [ _ ] C", () =>
  testSeparate({
    assumeHTML: "<b><br><br><img><img><hr><hr></b>",
    expectHTML: "<b><br><br></b><b><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("img"),
    expectRange: Range.at("b").atNext(),
  }));

describe("trisect element _ [ _ ] C", () =>
  testSeparate({
    assumeHTML: "<b><br><br><img><img><hr><hr></b>",
    expectHTML: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("br"),
    expectRange: Range.at("b"),
  }));

describe("bisect text at left", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN FEB</b><b> MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(0).toText(7),
    expectRange: Range.at("b").toNext(),
  }));

describe("bisect text in middle", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN </b><b>FEB</b><b> MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4).toText(7),
    expectRange: Range.at("b").atNext().toNext(),
  }));

describe("bisect text at right", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4).toText(11),
    expectRange: Range.at("b").atNext().toNext(),
  }));

describe("trisect text A [ B ] C", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN </b><b>FEB</b><b> MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4).toText(7),
    expectRange: Range.at("b").atNext().toNext(),
  }));

describe("trisect text A [ B ] _", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4).toText(11),
    expectRange: Range.at("b").atNext().toNext(),
  }));

describe("trisect text _ [ B ] C", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN FEB</b><b> MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(0).toText(7),
    expectRange: Range.at("b").toNext(),
  }));

describe("trisect text _ [ B ] _", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(0).toText(11),
    expectRange: Range.at("b").toNext(),
  }));

describe("trisect text A [ _ ] _", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(11),
    expectRange: Range.at("b").atNext(),
  }));

describe("trisect text A [ _ ] C", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4),
    expectRange: Range.at("b").atNext(),
  }));

describe("trisect text _ [ _ ] C", () =>
  testSeparate({
    assumeHTML: "<b>JAN FEB MAR</b>",
    expectHTML: "<b>JAN FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(),
    expectRange: Range.at("b"),
  }));
