// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { MockDOMParser } from "./document.mock.js";
import {
  createArrayFromList,
  createArrayFromRow,
  createArrayFromTable,
} from "./array.js";

const parser = new MockDOMParser();

describe("array", () => {
  it("creates a 1D array from a list", () => {
    const html = `
      <ol>
        <li><p>A</p></li>
        <li><p>B</p></li>
        <li><p>C</p></li>
      </ol>
    `;
    const document = parser.parseFromString(html, "text/html");
    const ol = document.querySelector("ol");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromList(ol);

    expect(compareElementArrays(array, wants)).toBe(true);
  });

  it("creates a 2D array from a list", () => {
    const html = `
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
    const document = parser.parseFromString(html, "text/html");
    const ol = document.querySelector("ol");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromList(ol);

    expect(compareElementArrays(array, [
      wants.slice(0, 4),
      wants.slice(4, 8),
      wants.slice(8),
    ])).toBe(true);
  });

  it("creates a 1D array from a row", () => {
    const html = `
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
    const document = parser.parseFromString(html, "text/html");
    const tr = document.querySelector("tr");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromRow(tr);

    expect(compareElementArrays(array, wants)).toBe(true);
  });

  it("creates a 2D array from a table", () => {
    const html = `
      <table>
        <tbody>
          <tr>
            <th><p>A</p></th>
            <td><p>A A</p></td>
            <td><p>A B</p></td>
            <td><p>A C</p></td>
          </tr>
          <tr>
            <th><p>B</p></th>
            <td><p>B A</p></td>
            <td><p>B B</p></td>
            <td><p>B C</p></td>
          </tr>
          <tr>
            <th><p>C</p></th>
            <td><p>C A</p></td>
            <td><p>C B</p></td>
            <td><p>C C</p></td>
          </tr>
        </tbody>
      </table>
    `;
    const document = parser.parseFromString(html, "text/html");
    const table = document.querySelector("table");
    const ps = document.querySelectorAll("p");
    const wants = Array.from(ps);

    const array = createArrayFromTable(table);

    expect(compareElementArrays(array, [
      wants.slice(0, 4),
      wants.slice(4, 8),
      wants.slice(8),
    ])).toBe(true);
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
