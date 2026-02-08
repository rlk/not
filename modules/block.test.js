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
import { moveDown, moveUp } from "./block.js";

expect.extend({
  toEqualHTML,
  toEqualRange,
  toEqualPoint,
});

function parse(html) {
  return new MockDOMParser().parseFromString(html, "text/html");
}

function getHTML(html, rangeBuilder, fun) {
  const document = new MockDOMParser().parseFromString(html, "text/html");
  const range = rangeBuilder.in(document);

  const _ = Command.create(range, false, (command) => fun(command, range));

  return document.body.innerHTML;
}

describe("block", () => {
  it("moves a sibling down to a child", () => {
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

    expect(getHTML(assumeHTML, Range.at("#A"), (command, range) => {
      return moveDown(command, range);
    })).toEqualHTML(expectHTML);
  });

  it("moves the last child down to a sibling", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p>
            <ol>
              <li id="B"><p>B</p></li>
              <li id="C"><p>C</p></li>
            </ol>
          </li>
        </ol>
      </article>
    `;
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p>
            <ol>
              <li id="B"><p>B</p></li>
            </ol>
          </li>
          <li id="C"><p>C</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#C"), (command, range) => {
      return moveDown(command, range);
    })).toEqualHTML(expectHTML);
  });

  it("moves the only child down to a sibling", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p>
            <ol>
              <li id="B"><p>B</p></li>
            </ol>
          </li>
        </ol>
      </article>
    `;
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#B"), (command, range) => {
      return moveDown(command, range);
    })).toEqualHTML(expectHTML);
  });

  it("doesn't move out of the root", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
        </ol>
      </article>
    `;
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#A"), (command, range) => {
      return moveDown(command, range);
    })).toEqualHTML(expectHTML);
  });

  it("moves a child up to a sibling", () => {
    const assumeHTML = `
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
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#A"), (command, range) => {
      return moveUp(command, range);
    })).toEqualHTML(expectHTML);
  });

  it("moves a sibling up to the only child", () => {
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
          <li id="A"><p>A</p>
            <ol>
              <li id="B"><p>B</p></li>
            </ol>
          </li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#B"), (command, range) => {
      return moveUp(command, range);
    })).toEqualHTML(expectHTML);
  });

  it("moves a sibling up to the last child", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p>
            <ol>
              <li id="B"><p>B</p></li>
            </ol>
          </li>
          <li id="C"><p>C</p></li>
        </ol>
      </article>
    `;
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p>
            <ol>
              <li id="B"><p>B</p></li>
              <li id="C"><p>C</p></li>
            </ol>
          </li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#C"), (command, range) => {
      return moveUp(command, range);
    })).toEqualHTML(expectHTML);
  });

});
