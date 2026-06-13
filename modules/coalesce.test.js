// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { exportForTesting } from "./change.js";
import { Command } from "./command.js";
import { nodeToString, parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Point, toEqualPoint } from "./point.js";
import { Range, toEqualRange } from "./range.js";

const { coalesce } = exportForTesting;

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
  toEqualPoint,
});

function testCoalesce({ html, want, node, test }) {
  const document = parseDocument(html);
  const range = Range.at("body").in(document);
  const command = Command.createInline(
    range,
    (command) => coalesce(command, node(document), range),
  );

  it("works", () => {
    expect(document.body.innerHTML).toEqual(want);
  });

  it("reverts", () => {
    command.undo();
    expect(document.body.innerHTML).toEqual(html);
  });

  it("repeats", () => {
    command.do();
    expect(document.body.innerHTML).toEqual(want);
  });

  it("passes", () => {
    console.log(nodeToString(document.body));
    expect(test(document)).toBeTruthy();
  });
}

describe("coalesce with redundancy at start", () =>
  testCoalesce({
    html: "<b>JAN </b><b>FEB</b> MAR",
    want: "<b>JAN FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  }));

describe("coalesce with redundancy in middle", () =>
  testCoalesce({
    html: "JAN <b>FEB</b><b> MAR</b> APR",
    want: "JAN <b>FEB MAR</b> APR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  }));

describe("coalesce with redundancy at end", () =>
  testCoalesce({
    html: "JAN <b>FEB</b><b> MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  }));

describe("coalesce with 2 redundancies", () =>
  testCoalesce({
    html: "JAN <b>FEB</b><b> MAR</b><b> APR</b> MAY",
    want: "JAN <b>FEB MAR APR</b> MAY",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  }));

// describe("empty", () =>
//   testCoalesce({
//     html: "<b></b>",
//     want: "",
//     node: (document) => document.body,
//     test: (document) => document.body.childNodes.length === 0,
//   }));

// describe("empty at start", () =>
//   testCoalesce({
//     html: "<b></b> FEB MAR",
//     want: " FEB MAR",
//     node: (document) => document.body,
//     test: (document) => document.body.childNodes.length === 1,
//   }));

// describe("empty in middle", () =>
//   testCoalesce({
//     html: "JAN <b></b> MAR",
//     want: "JAN  MAR",
//     node: (document) => document.body,
//     test: (document) => document.body.childNodes.length === 1,
//   }));

// describe("empty at end", () =>
//   testCoalesce({
//     html: "JAN FEB <b></b>",
//     want: "JAN FEB ",
//     node: (document) => document.body,
//     test: (document) => document.body.childNodes.length === 1,
//   }));

describe("coalesce with empty before", () =>
  testCoalesce({
    html: "JAN <b></b><b>FEB</b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  }));

describe("coalesce with empty after", () =>
  testCoalesce({
    html: "JAN <b>FEB</b><b></b> MAR",
    want: "JAN <b>FEB</b> MAR",
    node: (document) => document.body,
    test: (document) => document.querySelector("b").childNodes.length === 1,
  }));

function testSelection({ html, want, node, assumeRange, expectRange }) {
  const document = parseDocument(html);
  const range = assumeRange.in(document);
  const command = Command.createInline(
    range,
    (command) => coalesce(command, node(document), range),
  );

  it(`works`, () => {
    expect(document.body.innerHTML).toEqual(want);
    expect(command.getRedoRange()).toEqualRange(expectRange.in(document));
  });

  it(`reverts`, () => {
    command.undo();
    expect(document.body.innerHTML).toEqual(html);
  });

  it(`repeats`, () => {
    command.do();
    expect(document.body.innerHTML).toEqual(want);
  });
}

describe("coalesce with selection start in a removed text node", () =>
  testSelection({
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    assumeRange: Range.at("b + b").atText(1).to("body").toEnd(),
    expectRange: Range.at("b").atText(5).to("body").toEnd(),
  }));

describe("coalesce with selection end in a removed text node", () =>
  testSelection({
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    assumeRange: Range.at("body").to("b + b").toText(1),
    expectRange: Range.at("body").to("b").toText(5),
  }));

describe("coalesce with selection fully within a removed text node", () =>
  testSelection({
    html: "JAN <b>FEB </b><b>MAR </b>APR",
    want: "JAN <b>FEB MAR </b>APR",
    node: (document) => document.body,
    assumeRange: Range.at("b + b").atText(1).to("b + b").toText(2),
    expectRange: Range.at("b").atText(5).to("b").toText(6),
  }));

describe("coalesce with selection start in a removed element node", () =>
  testSelection({
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    assumeRange: Range.at("b + b > u + i").to("body").toEnd(),
    expectRange: Range.at("u + i + u + i").to("body").toEnd(),
  }));

describe("coalesce with selection end in a removed element node", () =>
  testSelection({
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    assumeRange: Range.at("b").to("b + b > u + i"),
    expectRange: Range.at("b").to("u + i + u + i"),
  }));

describe("coalesce with selection fully within in a removed element node", () =>
  testSelection({
    html: "<b><u>JAN</u><i>FEB</i></b><b><u>MAR</u><i>APR</i></b>",
    want: "<b><u>JAN</u><i>FEB</i><u>MAR</u><i>APR</i></b>",
    node: (document) => document.body,
    assumeRange: Range.at("b + b > u").to("b + b > i"),
    expectRange: Range.at("u + i + u").to("u + i + u + i"),
  }));
