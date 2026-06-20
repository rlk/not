// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import {
  Append,
  Assign,
  Attribute,
  Insert,
  Remove,
  Replace,
} from "./operation.js";

setParser(new MockDOMParser());

function testOperation({ assumeHTML, expectHTML, make, match }) {
  const document = parseDocument(assumeHTML);
  const operation = make(document);

  it("writes to a string", () => {
    expect(operation.toString("test")).toMatch(match);
  });

  it("performs", () => {
    operation.do();
    expect(document.body.innerHTML).toEqual(expectHTML);
  });

  it("reverts", () => {
    operation.undo();
    expect(document.body.innerHTML).toEqual(assumeHTML);
  });

  it("repeats", () => {
    operation.do();
    expect(document.body.innerHTML).toEqual(expectHTML);
  });
}

describe("Append", () =>
  testOperation({
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    make: (document) =>
      new Append(
        document.querySelector("p"),
        document.createTextNode(" MAR"),
      ),
    match: /parent.*JAN FEB.*child.*MAR/s,
  }));

describe("Insert", () =>
  testOperation({
    assumeHTML: "<p><b>JAN</b><i>MAR</i></p>",
    expectHTML: "<p><b>JAN</b> FEB <i>MAR</i></p>",
    make: (document) =>
      new Insert(
        document.querySelector("p"),
        document.createTextNode(" FEB "),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*MAR.*child.*FEB.*sibling.*MAR/s,
  }));

describe("Remove", () =>
  testOperation({
    assumeHTML: "<p><b>JAN</b><i>FEB</i></p>",
    expectHTML: "<p><b>JAN</b></p>",
    make: (document) =>
      new Remove(
        document.querySelector("p"),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*FEB.*child.*FEB.*sibling.*null/s,
  }));

describe("Replace", () =>
  testOperation({
    assumeHTML: "<p><b>JAN</b><i>FEB</i></p>",
    expectHTML: "<p><b>JAN</b>MAR</p>",
    make: (document) =>
      new Replace(
        document.querySelector("p"),
        document.createTextNode("MAR"),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*FEB.*newChild.*MAR.*oldChild.*FEB/s,
  }));

describe("Assign", () =>
  testOperation({
    assumeHTML: "<p><b>JAN</b><i>FEB</i></p>",
    expectHTML: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      new Assign(
        document.querySelector("i").firstChild,
        "MAR",
      ),
    match: /node.*FEB.*newValue.*MAR.*oldValue.*FEB/s,
  }));

describe("Assign with old value", () =>
  testOperation({
    assumeHTML: "<p><b>JAN</b><i>FEB</i></p>",
    expectHTML: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      new Assign(
        document.querySelector("i").firstChild,
        "MAR",
        "FEB",
      ),
    match: /node.*FEB.*newValue.*MAR.*oldValue.*FEB/s,
  }));

describe("Attribute", () =>
  testOperation({
    assumeHTML: `<p><b>JAN</b><i class="a">FEB</i></p>`,
    expectHTML: `<p><b>JAN</b><i class="b">FEB</i></p>`,
    make: (document) =>
      new Attribute(
        document.querySelector("i"),
        "class",
        "b",
      ),
    match: /node.*I.*newValue.*b.*oldValue.*a/s,
  }));

describe("Attribute with old value", () =>
  testOperation({
    assumeHTML: `<p><b>JAN</b><i class="a">FEB</i></p>`,
    expectHTML: `<p><b>JAN</b><i class="b">FEB</i></p>`,
    make: (document) =>
      new Attribute(
        document.querySelector("i"),
        "class",
        "b",
        "a",
      ),
    match: /node.*I.*newValue.*b.*oldValue.*a/s,
  }));

describe("Attribute with no new value", () =>
  testOperation({
    assumeHTML: `<p><b>JAN</b><i class="a">FEB</i></p>`,
    expectHTML: `<p><b>JAN</b><i>FEB</i></p>`,
    make: (document) =>
      new Attribute(
        document.querySelector("i"),
        "class",
      ),
    match: /node.*I.*newValue.*undefined.*oldValue.*a/s,
  }));

describe("Attribute with no old value", () =>
  testOperation({
    assumeHTML: `<p><b>JAN</b><i>FEB</i></p>`,
    expectHTML: `<p><b>JAN</b><i class="b">FEB</i></p>`,
    make: (document) =>
      new Attribute(
        document.querySelector("i"),
        "class",
        "b",
      ),
    match: /node.*I.*newValue.*b.*oldValue.*null/s,
  }));
