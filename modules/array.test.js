// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { MockDOMParser } from "./document.mock.js";
import { toEqualHTML } from "./document.js";
import {
  createArrayFromElement,
  createListFromArray,
  createRowFromArray,
  createTableFromArray,
} from "./array.js";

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

describe("array", () => {
  it("throws on a non-array element", () => {
    const html = "<body><p>Text</p></body>";
    const document = parser.parseFromString(html, "text/html");
    const p = document.querySelector("p");

    expect(() => createArrayFromElement(p)).toThrow(/Can't/);
  });

  it("creates a 1D array from an ordered list", () => {
    const document = parser.parseFromString(orderedHTML, "text/html");
    const ol = document.querySelector("ol");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromElement(ol);

    expect(compareElementArrays(array, wants)).toBe(true);
  });

  it("creates a 1D array from an unordered list", () => {
    const document = parser.parseFromString(unorderedHTML, "text/html");
    const ul = document.querySelector("ul");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromElement(ul);

    expect(compareElementArrays(array, wants)).toBe(true);
  });

  it("creates a 2D array from a list of lists", () => {
    const document = parser.parseFromString(outlineHTML, "text/html");
    const ol = document.querySelector("ol");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromElement(ol);

    expect(compareElementArrays(array, [
      wants.slice(0, 4),
      wants.slice(4, 8),
      wants.slice(8),
    ])).toBe(true);
  });

  it("creates a 1D array from a row", () => {
    const document = parser.parseFromString(rowHTML, "text/html");
    const tr = document.querySelector("tr");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromElement(tr);

    expect(compareElementArrays(array, wants)).toBe(true);
  });

  it("creates a 2D array from a table", () => {
    const document = parser.parseFromString(tableHTML, "text/html");
    const table = document.querySelector("table");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromElement(table);

    expect(compareElementArrays(array, [
      wants.slice(0, 4),
      wants.slice(4, 8),
      wants.slice(8),
    ])).toBe(true);
  });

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

  it("makes a round trip with a list", () => {
    const document = parser.parseFromString(outlineHTML, "text/html");
    const ol = document.querySelector("ol");
    const want = ol.outerHTML;

    const got = createListFromArray(document, createArrayFromElement(ol), "ol");

    expect(got.outerHTML).toEqualHTML(want);
  });

  it("makes a round trip with a table", () => {
    const document = parser.parseFromString(tableHTML, "text/html");
    const table = document.querySelector("table");
    const want = table.outerHTML;

    const got = createTableFromArray(document, createArrayFromElement(table));

    expect(got.outerHTML).toEqualHTML(want);
  });
});

function compareElementArrays(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length === b.length) {
      return a.map((_, i) => compareElementArrays(a[i], b[i])).every(Boolean);
    } else {
      return false;
    }
  } else {
    return a.outerHTML === b.outerHTML;
  }
}
