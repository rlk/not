// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";
import { Command } from "./command.js";
import { parseDocument, setParser, toEqualHTML } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range } from "./range.js";
import {
  blockHead,
  firstBlockChild,
  lastBlockChild,
  moveCount,
  nextBlockCousin,
  previousBlockCousin,
} from "./block.js";

setParser(new MockDOMParser());

expect.extend({
  toEqualHTML,
});

function getHTML(html, rangeBuilder, func) {
  const document = parseDocument(html);
  const range = rangeBuilder.in(document);

  const _ = Command.create(range, false, (command) => func(command, range));

  return document.body.innerHTML;
}

describe("block", () => {
  it("returns the head", () => {
    const html = `<article><h1>Title</h1></article>`;

    const document = parseDocument(html);
    const block = document.querySelector("article");

    expect(blockHead(block).tagName).toBe("H1");
  });

  it("returns the last child", () => {
    const html = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
        </ol>
      </article>
    `;

    const document = parseDocument(html);
    const block = document.querySelector("article");
    const want = document.querySelector("#B");

    expect(lastBlockChild(block)).toBe(want);
  });

  it("returns no last child", () => {
    const html = `<article><h1>Title</h1></article>`;

    const document = parseDocument(html);
    const block = document.querySelector("article");

    expect(lastBlockChild(block)).toBe(null);
  });

  it("returns the first child", () => {
    const html = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
        </ol>
      </article>
    `;

    const document = parseDocument(html);
    const block = document.querySelector("article");
    const want = document.querySelector("#A");

    expect(firstBlockChild(block)).toBe(want);
  });

  it("returns no first child", () => {
    const html = `<article><h1>Title</h1></article>`;

    const document = parseDocument(html);
    const block = document.querySelector("article");

    expect(firstBlockChild(block)).toBe(null);
  });

  describe("returns the", () => {
    const html = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p>
            <ol>
              <li id="B"><p>B</p></li>
              <li id="C"><p>C</p></li>
            </ol>
          </li>
          <li id="D"><p>D</p>
            <ol>
              <li id="E"><p>E</p></li>
              <li id="F"><p>F</p></li>
            </ol>
          </li>
        </ol>
      </article>
    `;

    const document = parseDocument(html);

    it("previous cousin when first", () => {
      const block = document.querySelector("#E");
      const want = document.querySelector("#B");
      expect(previousBlockCousin(block)).toBe(want);
    });

    it("next cousin when first", () => {
      const block = document.querySelector("#B");
      const want = document.querySelector("#E");
      expect(nextBlockCousin(block)).toBe(want);
    });

    it("previous cousin when last", () => {
      const block = document.querySelector("#F");
      const want = document.querySelector("#C");
      expect(previousBlockCousin(block)).toBe(want);
    });

    it("next cousin when last", () => {
      const block = document.querySelector("#C");
      const want = document.querySelector("#F");
      expect(nextBlockCousin(block)).toBe(want);
    });

    it("previous cousin or null if none", () => {
      const block = document.querySelector("#B");
      expect(previousBlockCousin(block)).toBe(null);
    });

    it("next cousin or null if none", () => {
      const block = document.querySelector("#F");
      expect(nextBlockCousin(block)).toBe(null);
    });
  });

  it("moves a sibling (at point) down to a child", () => {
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
      return moveCount(command, range, 1);
    })).toEqualHTML(expectHTML);
  });

  it("moves a sibling (at range) down to a child", () => {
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

    expect(getHTML(assumeHTML, Range.at("#A").to("#B"), (command, range) => {
      return moveCount(command, range, 1);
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
      return moveCount(command, range, 1);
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
      return moveCount(command, range, 1);
    })).toEqualHTML(expectHTML);
  });

  it("doesn't move down out of the root", () => {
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
      return moveCount(command, range, 1);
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
      return moveCount(command, range, -1);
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
      return moveCount(command, range, -1);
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
      return moveCount(command, range, -1);
    })).toEqualHTML(expectHTML);
  });

  it("doesn't move down up of the root", () => {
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
      return moveCount(command, range, -1);
    })).toEqualHTML(expectHTML);
  });

  it("moves to count -2", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
          <li id="C"><p>C</p></li>
        </ol>
      </article>
    `;
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="C"><p>C</p></li>
          <li id="B"><p>B</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#C"), (command, range) => {
      return moveCount(command, range, -2);
    })).toEqualHTML(expectHTML);
  });

  it("moves to count -1", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
          <li id="C"><p>C</p></li>
        </ol>
      </article>
    `;
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p>
            <ol>
            <li id="C"><p>C</p></li>
            </ol>
          </li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#C"), (command, range) => {
      return moveCount(command, range, -1);
    })).toEqualHTML(expectHTML);
  });

  it("moves to count +1", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
          <li id="C"><p>C</p></li>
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
          <li id="C"><p>C</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#A"), (command, range) => {
      return moveCount(command, range, 1);
    })).toEqualHTML(expectHTML);
  });

  it("moves to count +2", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
          <li id="C"><p>C</p></li>
        </ol>
      </article>
    `;
    const expectHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="B"><p>B</p></li>
          <li id="A"><p>A</p></li>
          <li id="C"><p>C</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#A"), (command, range) => {
      return moveCount(command, range, 2);
    })).toEqualHTML(expectHTML);
  });

  it("moves two siblings up to children", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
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

    expect(getHTML(assumeHTML, Range.at("#B").toEnd(), (command, range) => {
      return moveCount(command, range, -1);
    })).toEqualHTML(expectHTML);
  });

  it("moves the two last children down to siblings", () => {
    const assumeHTML = `
      <article><h1>Title</h1>
        <ol>
          <li id="A"><p>A</p>
            <ol>
              <li id="B"><p>B</p></li>
              <li id="C"><p>C</p></li>
              <li id="D"><p>D</p></li>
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
          <li id="D"><p>D</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#C").toEnd(), (command, range) => {
      return moveCount(command, range, 1);
    })).toEqualHTML(expectHTML);
  });

  it("moves the all children down to siblings", () => {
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
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
          <li id="C"><p>C</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#B").toEnd(), (command, range) => {
      return moveCount(command, range, 1);
    })).toEqualHTML(expectHTML);
  });

  it("doesn't move two down out of the root", () => {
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
          <li id="A"><p>A</p></li>
          <li id="B"><p>B</p></li>
        </ol>
      </article>
    `;

    expect(getHTML(assumeHTML, Range.at("#A").toEnd(), (command, range) => {
      return moveCount(command, range, 1);
    })).toEqualHTML(expectHTML);
  });
});
