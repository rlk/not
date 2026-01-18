// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { MockDOMParser } from "./document.mock.js";
import { toEqualHTML } from "./document.js";
import {
  createArrayFromElement,
  createTableFromArray,
  createListFromArray,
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

function createLI(document, ...children) {
  const element = document.createElement("LI");
  children.forEach((child) => {
    element.append(child);
  });
  return element;
}

function createUL(document, ...children) {
  const element = document.createElement("UL");
  children.forEach((child) => {
    element.append(child);
  });
  return element;
}

function list(document) {
  const p = (text) => createP(document, text);
  return [undefined, [p("A")], [p("B")], [p("C")]];
}

function table(document) {
  const p = (text) => createP(document, text);
  return [
    undefined,
    [p("A"), [p("AA")], [p("AB")], [p("AC")]],
    [p("B"), [p("BA")], [p("BB")], [p("BC")]],
    [p("C"), [p("CA")], [p("CB")], [p("CC")]],
  ];
}

function pruned(document) {
  const p = (text) => createP(document, text);
  const li = (...elements) => createLI(document, ...elements);
  const ul = (...elements) => createUL(document, ...elements);
  return [
    undefined,
    [
      p("A"),
      [p("AA"), [ul(li(p("AAA")), li(p("AAB")), li(p("AAC")))]],
      [p("AB"), [ul(li(p("ABA")), li(p("ABB")), li(p("ABC")))]],
      [p("AC"), [ul(li(p("ACA")), li(p("ACB")), li(p("ACC")))]],
    ],
    [
      p("B"),
      [p("BA"), [ul(li(p("BAA")), li(p("AAB")), li(p("BAC")))]],
      [p("BB"), [ul(li(p("BBA")), li(p("ABB")), li(p("BBC")))]],
      [p("BC"), [ul(li(p("BCA")), li(p("ACB")), li(p("BCC")))]],
    ],
    [
      p("C"),
      [p("CA"), [ul(li(p("CAA")), li(p("CAB")), li(p("CAC")))]],
      [p("CB"), [ul(li(p("CBA")), li(p("CBB")), li(p("CBC")))]],
      [p("CC"), [ul(li(p("CCA")), li(p("CCB")), li(p("CCC")))]],
    ],
  ];
}

function tree(document) {
  const p = (text) => createP(document, text);
  return [
    undefined,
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

function textOf(element) {
  return element?.outerHTML;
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

  it("makes a round trip with an unordered list", () => {
    const array = list(document);
    const element = createListFromArray(document, array, "UL");
    console.log("ELEMENT", element.outerHTML);
    const result = createArrayFromElement(element);
    console.log("GOT", mapArray(result, textOf))
    console.log("WANT", mapArray(array, textOf));
    expect(mapArray(result, textOf)).toEqual(mapArray(array, textOf));
  });

  it("makes a round trip with an ordered list", () => {
    const array = list(document);
    const element = createListFromArray(document, array, "OL");
    console.log("ELEMENT", element.outerHTML);
    const result = createArrayFromElement(element);
    console.log("GOT", mapArray(result, textOf))
    console.log("WANT", mapArray(array, textOf));
    expect(mapArray(result, textOf)).toEqual(mapArray(array, textOf));
  });

  it("makes a round trip with a 2D list", () => {
    const array = table(document);
    const element = createListFromArray(document, array, "OL");
    console.log("ELEMENT", element.outerHTML);
    const result = createArrayFromElement(element);
    console.log("GOT", mapArray(result, textOf))
    console.log("WANT", mapArray(array, textOf));
    expect(mapArray(result, textOf)).toEqual(mapArray(array, textOf));
  });

  it("makes a round trip with a 3D list", () => {
    const array = tree(document);
    const element = createListFromArray(document, array, "OL");
    console.log("ELEMENT", element.outerHTML);
    const result = createArrayFromElement(element);
    console.log("GOT", mapArray(result, textOf))
    console.log("WANT", mapArray(array, textOf));
    expect(mapArray(result, textOf)).toEqual(mapArray(array, textOf));
  });

  it("makes a round trip with a 2D table", () => {
    const array = table(document);
    const element = createTableFromArray(document, array);
    const result = createArrayFromElement(element);
    expect(mapArray(result, textOf)).toEqual(mapArray(array, textOf));
  });

  it("makes a round trip with a 3D table", () => {
    const array = tree(document);
    const element = createTableFromArray(document, array);
    const result = createArrayFromElement(element);
    expect(mapArray(result, textOf)).toEqual(mapArray(array, textOf));
  });

  it("makes a round trip with a 3D table depth 1", () => {
    const want = pruned(document);
    const array = tree(document);
    const element = createTableFromArray(document, array);
    const result = createArrayFromElement(element, 1);
    expect(mapArray(result, textOf)).toEqual(mapArray(want, textOf));
  });

  it("makes a round trip with a 3D table depth 2", () => {
    const array = tree(document);
    const element = createTableFromArray(document, array);
    const result = createArrayFromElement(element, 2);
    expect(mapArray(result, textOf)).toEqual(mapArray(array, textOf));
  });

  it("makes a round trip with a 3D table depth 3", () => {
    const array = tree(document);
    const element = createTableFromArray(document, array);
    const result = createArrayFromElement(element, 3);
    expect(mapArray(result, textOf)).toEqual(mapArray(array, textOf));
  });
});
