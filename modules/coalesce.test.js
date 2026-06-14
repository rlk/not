// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { exportForTesting } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range, toEqualRange } from "./range.js";

const { coalesce } = exportForTesting;

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

function testCoalesce(
  { assumeHTML, expectHTML, assumeRange, expectRange, node },
) {
  const document = parseDocument(assumeHTML);
  const command = Command.createInline(
    assumeRange.in(document),
    (command) => coalesce(command, node(document), assumeRange.in(document)),
  );

  it(`works`, () => {
    expect(document.body.innerHTML).toEqual(expectHTML);
    expect(command.getRedoRange()).toEqualRange(expectRange.in(document));
  });

  it(`reverts`, () => {
    command.undo();
    expect(document.body.innerHTML).toEqual(assumeHTML);
    expect(command.getUndoRange()).toEqualRange(assumeRange.in(document));
  });

  it(`repeats`, () => {
    command.do();
    expect(document.body.innerHTML).toEqual(expectHTML);
    expect(command.getRedoRange()).toEqualRange(expectRange.in(document));
  });
}

describe("coalesce with redundancy at start", () =>
  testCoalesce({
    assumeHTML: "<b>JAN</b><b> FEB</b> MAR",
    expectHTML: "<b>JAN FEB</b> MAR",
    assumeRange: Range.at("b").atText(0).to("b + b").toText(4),
    expectRange: Range.at("b").atText(0).toText(7),
    node: (document) => document.body,
  }));

describe("coalesce with redundancy in middle", () =>
  testCoalesce({
    assumeHTML: "JAN <b>FEB</b><b> MAR</b> APR",
    expectHTML: "JAN <b>FEB MAR</b> APR",
    assumeRange: Range.at("b").atText(0).to("b + b").toText(4),
    expectRange: Range.at("b").atText(0).toText(7),
    node: (document) => document.body,
  }));

describe("coalesce with redundancy at end", () =>
  testCoalesce({
    assumeHTML: "JAN <b>FEB</b><b> MAR</b>",
    expectHTML: "JAN <b>FEB MAR</b>",
    assumeRange: Range.at("b").atText(0).to("b + b").toText(4),
    expectRange: Range.at("b").atText(0).toText(7),
    node: (document) => document.body,
  }));

describe("coalesce with 2 redundancies", () =>
  testCoalesce({
    assumeHTML: "JAN <b>FEB</b><b> MAR</b><b> APR</b> MAY",
    expectHTML: "JAN <b>FEB MAR APR</b> MAY",
    assumeRange: Range.at("b").atText(0).to("b + b + b").toText(4),
    expectRange: Range.at("b").atText(0).toText(11),
    node: (document) => document.body,
  }));

describe("coalesce with empty before", () =>
  testCoalesce({
    assumeHTML: "JAN <b></b><b>FEB</b> MAR",
    expectHTML: "JAN <b>FEB</b> MAR",
    assumeRange: Range.at("b").toNext(),
    expectRange: Range.at("b").atText(0),
    node: (document) => document.body,
  }));

describe("coalesce with empty after", () =>
  testCoalesce({
    assumeHTML: "JAN <b>FEB</b><b></b> MAR",
    expectHTML: "JAN <b>FEB</b> MAR",
    assumeRange: Range.at("b").toNext().toNext(),
    expectRange: Range.at("b").atText(0).to("body").toText(4, 2),
    node: (document) => document.body,
  }));

describe("empty at start", () =>
  testCoalesce({
    assumeHTML: "<b></b> FEB MAR",
    expectHTML: " FEB MAR",
    assumeRange: Range.at("b"),
    expectRange: Range.at("body").atText(0),
    node: (document) => document.body,
  }));

describe("empty in middle", () =>
  testCoalesce({
    assumeHTML: "JAN <b></b> MAR",
    expectHTML: "JAN  MAR",
    assumeRange: Range.at("b"),
    expectRange: Range.at("body").atText(4),
    node: (document) => document.body,
  }));

describe("empty at end", () =>
  testCoalesce({
    assumeHTML: "JAN FEB <b></b>",
    expectHTML: "JAN FEB ",
    assumeRange: Range.at("b"),
    expectRange: Range.at("body").atText(8),
    node: (document) => document.body,
  }));

describe("coalesce with selection start in a removed text node", () =>
  testCoalesce({
    assumeHTML: "JAN <b>FEB </b><b>MAR </b>APR",
    expectHTML: "JAN <b>FEB MAR </b>APR",
    assumeRange: Range.at("b + b").atText(1).to("body").toEnd(),
    expectRange: Range.at("b").atText(5).to("body").toEnd(),
    node: (document) => document.body,
  }));

describe("coalesce with selection end in a removed text node", () =>
  testCoalesce({
    assumeHTML: "JAN <b>FEB </b><b>MAR </b>APR",
    expectHTML: "JAN <b>FEB MAR </b>APR",
    assumeRange: Range.at("body").to("b + b").toText(1),
    expectRange: Range.at("body").to("b").toText(5),
    node: (document) => document.body,
  }));

describe("coalesce with selection fully within a removed text node", () =>
  testCoalesce({
    assumeHTML: "JAN <b>FEB </b><b>MAR </b>APR",
    expectHTML: "JAN <b>FEB MAR </b>APR",
    assumeRange: Range.at("b + b").atText(1).to("b + b").toText(2),
    expectRange: Range.at("b").atText(5).to("b").toText(6),
    node: (document) => document.body,
  }));

describe("coalesce with selection start in a removed element node", () =>
  testCoalesce({
    assumeHTML: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    expectHTML: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    assumeRange: Range.at("b + b > u + i").to("body").toEnd(),
    expectRange: Range.at("u + i + u + i").to("body").toEnd(),
    node: (document) => document.body,
  }));

describe("coalesce with selection end in a removed element node", () =>
  testCoalesce({
    assumeHTML: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    expectHTML: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    assumeRange: Range.at("b").to("b + b > u + i"),
    expectRange: Range.at("b").to("u + i + u + i"),
    node: (document) => document.body,
  }));

describe("coalesce with selection fully within in a removed element node", () =>
  testCoalesce({
    assumeHTML: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    expectHTML: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    assumeRange: Range.at("b + b > u").to("b + b > i"),
    expectRange: Range.at("u + i + u").to("u + i + u + i"),
    node: (document) => document.body,
  }));
