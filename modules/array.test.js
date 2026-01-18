// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { MockDOMParser } from "./document.mock.js";
import { toEqualHTML } from "./document.js";
import {
  createArrayFromElement,
  createListFromArray,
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

  it("fails an assertion", () => {
    expect(() => createTableFromArray([])).toThrow(/non-empty array/);
  });

  it("makes a round trip with an unordered list", () => {
    const array0 = list(document);
    const element0 = createListFromArray(document, array0, "UL");
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0);
    const element1 = createListFromArray(document, array1, "UL");
    const html1 = element1.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array0, textOf));
    expect(html1).toEqual(html0);
  });

  it("makes a round trip with an ordered list", () => {
    const array0 = list(document);
    const element0 = createListFromArray(document, array0, "OL");
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0);
    const element1 = createListFromArray(document, array1, "OL");
    const html1 = element1.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array0, textOf));
    expect(html1).toEqual(html0);
  });

  it("makes a round trip with a 2D list", () => {
    const array0 = table(document);
    const element0 = createListFromArray(document, array0, "OL");
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0);
    const element1 = createListFromArray(document, array1, "OL");
    const html1 = element1.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array0, textOf));
    expect(html1).toEqual(html0);
  });

  it("makes a round trip with a 3D list", () => {
    const array0 = tree(document);
    const element0 = createListFromArray(document, array0, "OL");
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0);
    const element1 = createListFromArray(document, array1, "OL");
    const html1 = element1.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array0, textOf));
    expect(html1).toEqual(html0);
  });

  it("makes a round trip with a 2D table", () => {
    const array0 = table(document);
    const element0 = createTableFromArray(document, array0);
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0);
    const element1 = createTableFromArray(document, array1);
    const html1 = element1.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array0, textOf));
    expect(html1).toEqual(html0);
  });

  it("makes a round trip with a 3D table", () => {
    const array0 = tree(document);
    const element0 = createTableFromArray(document, array0);
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0);
    const element1 = createTableFromArray(document, array1);
    const html1 = element1.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array0, textOf));
    expect(html1).toEqual(html0);
  });

  it("makes a round trip with a 3D table depth 1", () => {
    const array0 = tree(document);
    const element0 = createTableFromArray(document, array0);
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0, 1);
    const element1 = createTableFromArray(document, array1);
    const html1 = element1.outerHTML;

    const array2 = pruned(document);
    const element2 = createTableFromArray(document, array2);
    const html2 = element2.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array2, textOf));
    expect(html1).toEqual(html2);
  });

  it("makes a round trip with a 3D table depth 2", () => {
    const array0 = tree(document);
    const element0 = createTableFromArray(document, array0);
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0, 2);
    const element1 = createTableFromArray(document, array1);
    const html1 = element1.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array0, textOf));
    expect(html1).toEqual(html0);
  });

  it("makes a round trip with a 3D table depth 3", () => {
    const array0 = tree(document);
    const element0 = createTableFromArray(document, array0);
    const html0 = element0.outerHTML;

    const array1 = createArrayFromElement(element0, 3);
    const element1 = createTableFromArray(document, array1);
    const html1 = element1.outerHTML;

    expect(mapArray(array1, textOf)).toEqual(mapArray(array0, textOf));
    expect(html1).toEqual(html0);
  });
});

function treeHTML(x, y, z) {
  return `
    <${x}>
      <li>
        <p>A</p>
        <${y}>
          <li>
            <p>AA</p>
            <${z}>
              <li><p>AAA</p></li>
              <li><p>AAB</p></li>
              <li><p>AAC</p></li>
            </${z}>
          </li>
          <li>
            <p>AB</p>
            <${z}>
              <li><p>ABA</p></li>
              <li><p>ABB</p></li>
              <li><p>ABC</p></li>
            </${z}>
            </li>
          <li>
            <p>AC</p>
            <${z}>
              <li><p>ACA</p></li>
              <li><p>ACB</p></li>
              <li><p>ACC</p></li>
            </${z}>
          </li>
        </${y}>
      </li>
      <li>
        <p>B</p>
        <${y}>
          <li>
            <p>BA</p>
            <${z}>
              <li><p>BAA</p></li>
              <li><p>AAB</p></li>
              <li><p>BAC</p></li>
            </${z}>
          </li>
          <li>
            <p>BB</p>
            <${z}>
              <li><p>BBA</p></li>
              <li><p>ABB</p></li>
              <li><p>BBC</p></li>
            </${z}>
            </li>
          <li>
            <p>BC</p>
            <${z}>
              <li><p>BCA</p></li>
              <li><p>ACB</p></li>
              <li><p>BCC</p></li>
            </${z}>
          </li>
        </${y}>
      </li>
      <li>
        <p>C</p>
        <${y}>
          <li>
            <p>CA</p>
            <${z}>
              <li><p>CAA</p></li>
              <li><p>CAB</p></li>
              <li><p>CAC</p></li>
            </${z}>
          </li>
          <li>
            <p>CB</p>
            <${z}>
              <li><p>CBA</p></li>
              <li><p>CBB</p></li>
              <li><p>CBC</p></li>
            </${z}>
            </li>
          <li>
            <p>CC</p>
            <${z}>
              <li><p>CCA</p></li>
              <li><p>CCB</p></li>
              <li><p>CCC</p></li>
            </${z}>
          </li>
        </${y}>
      </li>
    </${x}>
  `;
}

describe("nested renaming", () => {
  it("renames all by default", () => {
    const assumeHTML = treeHTML("ol", "ol", "ol");
    const expectHTML = treeHTML("ul", "ul", "ul");

    const document = parser.parseFromString(assumeHTML, "text/html");
    const array = createArrayFromElement(document.querySelector("ol"));
    const element = createListFromArray(document, array, "ul");

    expect(element.outerHTML).toEqualHTML(expectHTML);
  });

  it("renames 1 level", () => {
    const assumeHTML = treeHTML("ol", "ol", "ol");
    const expectHTML = treeHTML("ul", "ol", "ol");

    const document = parser.parseFromString(assumeHTML, "text/html");
    const array = createArrayFromElement(document.querySelector("ol"), 1);
    const element = createListFromArray(document, array, "ul");

    expect(element.outerHTML).toEqualHTML(expectHTML);
  });

  it("renames 2 levels", () => {
    const assumeHTML = treeHTML("ol", "ol", "ol");
    const expectHTML = treeHTML("ul", "ul", "ol");

    const document = parser.parseFromString(assumeHTML, "text/html");
    const array = createArrayFromElement(document.querySelector("ol"), 2);
    const element = createListFromArray(document, array, "ul");

    expect(element.outerHTML).toEqualHTML(expectHTML);
  });

  it("renames 3 levels", () => {
    const assumeHTML = treeHTML("ol", "ol", "ol");
    const expectHTML = treeHTML("ul", "ul", "ul");

    const document = parser.parseFromString(assumeHTML, "text/html");
    const array = createArrayFromElement(document.querySelector("ol"), 3);
    const element = createListFromArray(document, array, "ul");

    expect(element.outerHTML).toEqualHTML(expectHTML);
  });
});
