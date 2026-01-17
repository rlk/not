// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { MockDOMParser } from "./document.mock.js";
import { toEqualHTML } from "./document.js";
import {
  createArrayFromElement,
  createArrayFromList,
  createListFromArray,
  createOrderedListFromArray,
  createRowFromArray,
  createTableFromArray,
  createUnorderedListFromArray,
  mapArray,
} from "./oldarray.js";

const parser = new MockDOMParser();

expect.extend({
  toEqualHTML,
});

const orderedHTML = `
  <ol>
    <li><p>A</p></li>
    <li><p>B</p></li>
    <li><p>C</p></li>
  </ol>
`;

const unorderedHTML = `
  <ul>
    <li><p>A</p></li>
    <li><p>B</p></li>
    <li><p>C</p></li>
  </ul>
`;

const outlineHTML = `
  <ol>
    <li><p>A</p><ol>
      <li><p>A A</p></li>
      <li><p>A B</p></li>
      <li><p>A C</p></li>
    </ol></li>
    <li><p>B</p><ol>
      <li><p>B A</p></li>
      <li><p>B B</p></li>
      <li><p>B C</p></li>
    </ol></li>
    <li><p>C</p><ol>
      <li><p>C A</p></li>
      <li><p>C B</p></li>
      <li><p>C C</p></li>
    </ol></li>
  </ol>
`;

const treeHTML = `
  <ol>
    <li><p>A</p><ol>
      <li><p>A A</p><ol>
        <li><p>A A A</p></li>
        <li><p>A A B</p></li>
      </ol></li>
      <li><p>A B</p><ol>
        <li><p>A B A</p></li>
        <li><p>A B B</p></li>
      </ol></li>
    </ol></li>
    <li><p>B</p><ol>
      <li><p>B A</p><ol>
        <li><p>B A A</p></li>
        <li><p>B A B</p></li>
      </ol></li>
      <li><p>B B</p><ol>
        <li><p>B B A</p></li>
        <li><p>B B B</p></li>
      </ol></li>
    </ol></li>
  </ol>
`;

const rowHTML = `
 <table>
   <tbody>
    <tr>
      <td><p>A</p></td>
      <td><p>B</p></td>
      <td><p>C</p></td>
    </tr>
    </tbody>
  </table>
`;

const tableHTML = `
  <table>
    <tbody>
      <tr>
        <td><p>A</p></td>
        <td><p>A A</p></td>
        <td><p>A B</p></td>
        <td><p>A C</p></td>
      </tr>
      <tr>
        <td><p>B</p></td>
        <td><p>B A</p></td>
        <td><p>B B</p></td>
        <td><p>B C</p></td>
      </tr>
      <tr>
        <td><p>C</p></td>
        <td><p>C A</p></td>
        <td><p>C B</p></td>
        <td><p>C C</p></td>
      </tr>
    </tbody>
  </table>
`;

function textOf(element) {
  if (element.childNodes.length === 1) {
    return element.childNodes[0].nodeValue;
  } else {
    return "...";
  }
}

describe("to array", () => {
  it("creates a 1D array from an ordered list", () => {
    const document = parser.parseFromString(orderedHTML, "text/html");
    const ol = document.querySelector("ol");

    const array = createArrayFromElement(ol);

    expect(mapArray(array, textOf)).toEqual([
      "A",
      "B",
      "C",
    ]);
  });

  it("creates a 1D array from an unordered list", () => {
    const document = parser.parseFromString(unorderedHTML, "text/html");
    const ul = document.querySelector("ul");

    const array = createArrayFromElement(ul);

    expect(mapArray(array, textOf)).toEqual([
      "A",
      "B",
      "C",
    ]);
  });

  it("creates a 2D array from a list of lists", () => {
    const document = parser.parseFromString(outlineHTML, "text/html");
    const ol = document.querySelector("ol");

    const array = createArrayFromElement(ol);

    expect(mapArray(array, textOf)).toEqual([
      ["A", "A A", "A B", "A C"],
      ["B", "B A", "B B", "B C"],
      ["C", "C A", "C B", "C C"],
    ]);
  });

  it("creates a 1D array from a tree", () => {
    const document = parser.parseFromString(treeHTML, "text/html");
    const ol = document.querySelector("ol");

    const array = createArrayFromList(ol, 1);

    expect(mapArray(array, textOf)).toEqual([
      ["A", "..."],
      ["B", "..."],
    ]);
  });

  it("creates a 2D array from a tree", () => {
    const document = parser.parseFromString(treeHTML, "text/html");
    const ol = document.querySelector("ol");

    const array = createArrayFromList(ol, 2);

    expect(mapArray(array, textOf)).toEqual([
      ["A", ["A A", "..."], ["A B", "..."]],
      ["B", ["B A", "..."], ["B B", "..."]],
    ]);
  });

  it("creates a 3D array from a tree", () => {
    const document = parser.parseFromString(treeHTML, "text/html");
    const ol = document.querySelector("ol");

    const array = createArrayFromList(ol, 3);

    expect(mapArray(array, textOf)).toEqual([
      ["A", ["A A", "A A A", "A A B"], ["A B", "A B A", "A B B"]],
      ["B", ["B A", "B A A", "B A B"], ["B B", "B B A", "B B B"]],
    ]);
  });

  it("creates a 1D array from a row", () => {
    const document = parser.parseFromString(rowHTML, "text/html");
    const tr = document.querySelector("tr");

    const array = createArrayFromElement(tr);

    expect(mapArray(array, textOf)).toEqual([
      "A",
      "B",
      "C",
    ]);
  });

  it("creates a 2D array from a table", () => {
    const document = parser.parseFromString(tableHTML, "text/html");
    const table = document.querySelector("table");

    const array = createArrayFromElement(table);

    expect(mapArray(array, textOf)).toEqual([
      ["A", "A A", "A B", "A C"],
      ["B", "B A", "B B", "B C"],
      ["C", "C A", "C B", "C C"],
    ]);
  });

  it("throws on a non-array element", () => {
    const html = "<body><p>Text</p></body>";
    const document = parser.parseFromString(html, "text/html");
    const p = document.querySelector("p");

    expect(() => createArrayFromElement(p)).toThrow(/Can't/);
  });
});

describe("from array", () => {
  it("creates a list from a 1D array", () => {
    const document = parser.parseFromString(orderedHTML, "text/html");
    const want = document.querySelector("ol").outerHTML;
    const ps = document.querySelectorAll("p");
    const array = Array.from(ps);

    const got = createListFromArray(document, array, "ol");

    expect(got.outerHTML).toEqualHTML(want);
  });

  it("creates a list from a 2D array", () => {
    const document = parser.parseFromString(outlineHTML, "text/html");
    const want = document.querySelector("ol").outerHTML;
    const ps = document.querySelectorAll("p");
    const array = [
      Array.from(ps).slice(0, 4),
      Array.from(ps).slice(4, 8),
      Array.from(ps).slice(8),
    ];

    const got = createListFromArray(document, array, "ol");

    expect(got.outerHTML).toEqualHTML(want);
  });

  it("creates a row from a 1D array", () => {
    const document = parser.parseFromString(rowHTML, "text/html");
    const want = document.querySelector("tr").outerHTML;
    const ps = document.querySelectorAll("p");
    const array = Array.from(ps);

    const got = createRowFromArray(document, array);

    expect(got.outerHTML).toEqualHTML(want);
  });

  it("creates a table from a 2D array", () => {
    const document = parser.parseFromString(tableHTML, "text/html");
    const want = document.querySelector("table").outerHTML;
    const ps = document.querySelectorAll("p");
    const array = [
      Array.from(ps).slice(0, 4),
      Array.from(ps).slice(4, 8),
      Array.from(ps).slice(8),
    ];

    const got = createTableFromArray(document, array);

    expect(got.outerHTML).toEqualHTML(want);
  });

  it("creates a table of lists from a tree", () => {
    const document = parser.parseFromString(treeHTML, "text/html");
    const ol = document.querySelector("ol");

    const got = createTableFromArray(document, createArrayFromList(ol, 1));
    const trs = Array.from(got.querySelectorAll("tr"));

    expect(trs[0].outerHTML)
      .toMatch(/<tr><td><p>A<.p><.td><td><ol>.*<.ol><.td><.tr>/s);
    expect(trs[1].outerHTML)
      .toMatch(/<tr><td><p>B<.p><.td><td><ol>.*<.ol><.td><.tr>/s);
  });

  it("throws creating a list", () => {
    expect(() => createListFromArray(false)).toThrow(/list/);
  });

  it("throws creating an ordered list", () => {
    expect(() => createOrderedListFromArray(false)).toThrow(/list/);
  });

  it("throws creating an unordered list", () => {
    expect(() => createUnorderedListFromArray(false)).toThrow(/list/);
  });

  it("throws creating a row", () => {
    expect(() => createRowFromArray(false)).toThrow(/row/);
  });

  it("throws creating a table", () => {
    expect(() => createTableFromArray(false)).toThrow(/table/);
  });
});

describe("round trip", () => {
  it("succeeds with a list", () => {
    const document = parser.parseFromString(outlineHTML, "text/html");
    const ol = document.querySelector("ol");
    const want = ol.outerHTML;

    const got = createListFromArray(document, createArrayFromElement(ol), "ol");

    expect(got.outerHTML).toEqualHTML(want);
  });

  it("succeeds with a table", () => {
    const document = parser.parseFromString(tableHTML, "text/html");
    const table = document.querySelector("table");
    const want = table.outerHTML;

    const got = createTableFromArray(document, createArrayFromElement(table));

    expect(got.outerHTML).toEqualHTML(want);
  });
});
