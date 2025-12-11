// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, beforeEach, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Range, toEqualRange } from "./range.js";
import { Point, toEqualPoint } from "./point.js";
import { Selection } from "./selection.js";

expect.extend({
  toEqualRange,
  toEqualPoint,
});

function parse(html) {
  return new DOMParser().parseFromString(html, "text/html");
}

describe("Selection", () => {
  const html = `
    <ul>
      <li id="a"><p contenteditable="plaintext-only">a</p>
        <ul>
          <li id="aa"><p contenteditable="plaintext-only">aa</p></li>
          <li id="ab"><p contenteditable="plaintext-only">ab</p></li>
          <li id="ac"><p contenteditable="plaintext-only">ac</p></li>
        </ul>
      </li>
      <li id="b"><p contenteditable="plaintext-only">b</p>
        <ul>
          <li id="ba"><p contenteditable="plaintext-only">ba</p></li>
          <li id="bb"><p contenteditable="plaintext-only">bb</p></li>
          <li id="bc"><p contenteditable="plaintext-only">bc</p></li>
        </ul>
      </li>
      <li id="c"><p contenteditable="plaintext-only">c</p>
        <ul>
          <li id="ca"><p contenteditable="plaintext-only">ca</p></li>
          <li id="cb"><p contenteditable="plaintext-only">cb</p></li>
          <li id="cc"><p contenteditable="plaintext-only">cc</p></li>
        </ul>
      </li>
    </ul>
  `;
  let document;
  let selection;

  beforeAll(() => {
    document = parse(html);
    document.selection = new MockSelection();
    document.createRange = function () {
      return new MockRange();
    };
    document.getSelection = function () {
      return document.selection;
    };
  });

  beforeEach(() => {
    selection = new Selection(document);
  });


  it("moves down", () => {
    const got = selection.moveNext(Range.at("#aa").in(document));
    expect(got).toEqualRange(Range.at("#ab").in(document));
  });

  it("moves up", () => {
    const got = selection.movePrevious(Range.at("#ab").in(document));
    expect(got).toEqualRange(Range.at("#aa").in(document));
  });

  it("moves out", () => {
    const got = selection.moveOut(Range.at("#ab").in(document));
    expect(got).toEqualRange(Range.at("#a").in(document));
  });

  it("jumps down", () => {
    const got = selection.jumpNext(Range.at("#a").in(document));
    expect(got).toEqualRange(Range.at("#b").in(document));
  });

  it("jumps up", () => {
    const got = selection.jumpPrevious(Range.at("#b").in(document));
    expect(got).toEqualRange(Range.at("#a").in(document));
  });

  it("deselects down", () => {
    const got = selection.moveNext(Range.at("#ab").to("#ac").in(document));
    expect(got).toEqualRange(Range.at("#ab").in(document));
  });

  it("deselects up", () => {
    const got = selection.movePrevious(Range.at("#ab").to("#ac").in(document));
    expect(got).toEqualRange(Range.at("#aa").in(document));
  });

  it("deselects out", () => {
    const got = selection.moveOut(Range.at("#ab").to("#ac").in(document));
    expect(got).toEqualRange(Range.at("#a").in(document));
  });

  it("selects down", () => {
    const got = selection.selectNext(Range.at("#aa").in(document));
    expect(got).toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("selects up", () => {
    const got = selection.selectPrevious(Range.at("#ab").in(document));
    expect(got).toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("extends selection down", () => {
    const got = selection.selectNext(Range.at("#aa").to("#ab").in(document));
    expect(got).toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("extends selection up", () => {
    const got = selection.selectPrevious(Range.at("#ab").to("#ac").in(document));
    expect(got).toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("getRange returns no selection", () => {
    expect(selection.getInlineRange()).toBe(undefined);
  });

  it("BlockRange works", () => {
    const range = Range.at("#ab").to("#ac").in(document);
    selection.setBlockRange(range);
    expect(selection.getBlockRange()).toEqual(range);
  });

  it("InlineRange works", () => {
    const range = Range.at("#ab").to("#ac").in(document);
    selection.setInlineRange(range);
    expect(selection.getInlineRange()).toEqual(range);
  });

  it("InlinePoint works", () => {
    const range = Range.at("#ab").in(document);
    selection.setInlinePoint(range.to);
    expect(selection.getInlineRange()).toEqual(range);
  });
});

// https://developer.mozilla.org/en-US/docs/Web/API/Range
class MockRange {
  setStart(container, offset) {
    this.startContainer = container;
    this.startOffset = offset;
  }
  setEnd(container, offset) {
    this.endContainer = container;
    this.endOffset = offset;
  }
}

// https://developer.mozilla.org/en-US/docs/Web/API/Selection
class MockSelection {
  constructor() {
    this.removeAllRanges();
  }
  removeAllRanges() {
    this.ranges = [];
    this.rangeCount = 0;
  }
  addRange(range) {
    this.ranges.push(range);
    this.rangeCount = this.ranges.length;
  }
  getRangeAt(i) {
    return this.ranges[i];
  }
}
