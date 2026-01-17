// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { MockDOMParser } from "./document.mock.js";
import { toEqualHTML } from "./document.js";
import {
  createArrayFromElement,
  createListItemFromArray,
  createTableFromArray,
  mapArray,
} from "./array.js";

const parser = new MockDOMParser();

expect.extend({
  toEqualHTML,
});

function createP(document, text) {
  const element = document.createElement("P");
  element.append(text);
  return element;
}

function list(document) {
  const p = (text) => createP(document, text);
  return [p("X"), [p("A")], [p("B")], [p("C")]];
}

function table(document) {
  const p = (text) => createP(document, text);
  return [
    p("X"),
    [p("A"), [p("AA")], [p("AB")], [p("AC")]],
    [p("B"), [p("BA")], [p("BB")], [p("BC")]],
    [p("C"), [p("CA")], [p("CB")], [p("CC")]],
  ];
}

function tree(document) {
  const p = (text) => createP(document, text);
  return [
    p("X"),
    [
      p("A"),
      [p("AA"), [p("AAA")], [p("AAB")], [p("AAC")]],
      [p("AB"), [p("ABA")], [p("ABB")], [p("ABC")]],
      [p("AC"), [p("ACA")], [p("ACB")], [p("ACC")]],
    ],
    [
      p("B"),
      [p("BA"), [p("BAA")], [p("AAB")], [p("BAC")]],
      [p("BB"), [p("BBA")], [p("ABB")], [p("BBC")]],
      [p("BC"), [p("BCA")], [p("ACB")], [p("BCC")]],
    ],
    [
      p("C"),
      [p("CA"), [p("CAA")], [p("CAB")], [p("CAC")]],
      [p("CB"), [p("CBA")], [p("CBB")], [p("CBC")]],
      [p("CC"), [p("CCA")], [p("CCB")], [p("CCC")]],
    ],
  ];
}

describe("array", () => {
  let document;

  beforeEach(() => {
    document = parser.parseFromString("<article></article>", "text/html");
  });

  it("creates an array", () => {
    const array = tree(document);

    expect(array[1][0].textContent).toEqual("A");
    expect(array[2][0].textContent).toEqual("B");

    expect(array[1][1][0].textContent).toEqual("AA");
    expect(array[1][2][0].textContent).toEqual("AB");

    expect(array[1][1][1][0].textContent).toEqual("AAA");
    expect(array[1][1][2][0].textContent).toEqual("AAB");
    expect(array[1][2][1][0].textContent).toEqual("ABA");
    expect(array[2][1][1][0].textContent).toEqual("BAA");
  });

  it("makes a round trip with a list", () => {
    const array = list(document);
    const element = createListItemFromArray(document, array);
    const result = createArrayFromElement(element);
    expect(result).toEqual(array);
  });

  it("makes a round trip with a table", () => {
    const array = table(document);
    const element = createTableFromArray(document, array);
    const result = createArrayFromElement(element);
    expect(result).toEqual(array);
  });

  it("makes a round trip with a tree", () => {
    const array = tree(document);
    const element = createTableFromArray(document, array);
    const result = createArrayFromElement(element);
    expect(result).toEqual(array);
  });
});
