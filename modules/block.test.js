// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Command } from "./command.js";
import { normalize, toEqualHTML } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Point, toEqualPoint } from "./point.js";
import { Range, toEqualRange } from "./range.js";
import { moveDown } from "./block.js";

expect.extend({
  toEqualHTML,
  toEqualRange,
  toEqualPoint,
});

function parse(html) {
  return new MockDOMParser().parseFromString(html, "text/html");
}

describe("block", () => {
  it("goes", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
        </ol>
      </article>
    `;
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="B"><p>B</p>
            <ol>
              <li id="A"><p>A</p></li>
            </ol>
          </li>
        </ol>
      </article>
    `;

    const document = parse(assumeHTML);
    const range = Range.at("#A").in(document);
    const command = Command.create(
      range,
      false,
      (command) => moveDown(command, range),
    );

    expect(document.body.innerHTML).toEqualHTML(expectHTML);
  });
});
