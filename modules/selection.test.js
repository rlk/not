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
          <p id="xx"></p>
        </ul>
      </li>
    </ul>
  `;
  let document;
  let selection;
  let scrollOptions;
  let focused;
  let blurred;

  beforeEach(() => {
    document = parse(html);
    selection = new Selection(document);
    scrollOptions = undefined;
    focused = undefined;
    blurred = undefined;

    document.selection = new MockSelection();
    document.createRange = function() {
      return new MockRange();
    };
    document.getSelection = function() {
      return document.selection;
    };

    Array.from(document.querySelectorAll("[contenteditable]")).forEach((e) => {
      e.scrollIntoView = function(options) {
        scrollOptions = options;
      }
      e.focus = function() {
        focused = e;
      }
      e.blur = function() {
        blurred = e;
      }
  });
  });

  it("moves down", () => {
    expect(selection.moveNext(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("moves up", () => {
    expect(selection.movePrevious(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("moves out", () => {
    expect(selection.moveOut(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("jumps down", () => {
    expect(selection.jumpNext(Range.at("#a").in(document)))
      .toEqualRange(Range.at("#b").in(document));
  });

  it("jumps up", () => {
    expect(selection.jumpPrevious(Range.at("#b").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("deselects down", () => {
    expect(selection.moveNext(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#ab").in(document));
  });

  it("deselects up", () => {
    expect(selection.movePrevious(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("deselects out", () => {
    expect(selection.moveOut(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#a").in(document));
  });

  it("selects down", () => {
    expect(selection.selectNext(Range.at("#aa").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("selects up", () => {
    expect(selection.selectPrevious(Range.at("#ab").in(document)))
      .toEqualRange(Range.at("#ab").to("#ac").in(document));
  });

  it("extends selection down", () => {
    expect(selection.selectNext(Range.at("#aa").to("#ab").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("extends selection up", () => {
    expect(selection.selectPrevious(Range.at("#ab").to("#ac").in(document)))
      .toEqualRange(Range.at("#aa").to("#ac").in(document));
  });

  it("scrolls", () => {
    selection.scrollTo(document.querySelector("#aa"));
    expect(scrollOptions.block).toBe("nearest");
  });

  it("centers", () => {
    selection.center(Range.at("#aa").in(document));
    expect(scrollOptions.block).toBe("center");
  });

  it("enters editable", () => {
    const target = document.querySelector("#aa > p");
    selection.enter(Range.at("#aa > p").in(document));
    expect(focused).toBe(target);
  });

  it("enters selectable", () => {
    const target = document.querySelector("#aa > p");
    selection.enter(Range.at("#aa").in(document));
    expect(focused).toBe(target);
  });

  it("leaves", () => {
    const target = document.querySelector("#aa > p");
    document.activeElement = target;
    selection.leave();
    expect(blurred).toBe(target);
  });

  it("focuses out on a selectable", () => {
    selection.focusOut(document.querySelector("#aa"));
    expect(selection.getBlockRange())
      .toEqualRange(Range.at("#aa").in(document));
  });

  it("focuses in on an editable", () => {
    selection.focusIn(document.querySelector("#aa > p"));
    expect(selection.getInlineRange())
      .toEqualRange(Range.at("#aa > p").atText(0).toText(2).in(document));
  });

  it("set and getBlockRange work", () => {
    const range = Range.at("#ab").to("#ac").in(document);
    selection.setBlockRange(range);
    expect(selection.getBlockRange()).toEqual(range);
  });

  it("setBlockRange sets selected", () => {
    selection.setBlockRange(Range.at("#aa").to("#ac").in(document));

    const selected = document.querySelectorAll(".selected");
    expect(selected.length).toBe(2);
    expect(selected.item(0)).toEqual(document.getElementById("aa"));
    expect(selected.item(1)).toEqual(document.getElementById("ab"));
  });

  it("setBlockRange clears selected", () => {
    selection.setBlockRange(Range.at("#aa").to("#ac").in(document));
    selection.setBlockRange(Range.at("#ba").to("#bc").in(document));

    const selected = document.querySelectorAll(".selected");
    expect(selected.length).toBe(2);
    expect(selected.item(0)).toEqual(document.getElementById("ba"));
    expect(selected.item(1)).toEqual(document.getElementById("bb"));
  });

  it("setBlockRange throws common container", () => {
    const range = Range.at("#ab").to("#bb").in(document);
    expect(() => selection.setBlockRange(range))
      .toThrow(/range must have a common container/);
  });

  it("setBlockRange throws selectable start", () => {
    const range = Range.at("#xx").in(document);
    expect(() => selection.setBlockRange(range))
      .toThrow(/range start must be selectable/);
  });

  it("setBlockRange throws selectable end", () => {
    const range = Range.at("#ca").to("#xx").in(document);
    expect(() => selection.setBlockRange(range))
      .toThrow(/range end must be selectable/);
  });

  it("set and getInlineRange work", () => {
    const range = Range.at("#ab").to("#ac").in(document);
    selection.setInlineRange(range);
    expect(selection.getInlineRange()).toEqual(range);
  });

  it("setInlinePoint works", () => {
    const range = Range.at("#ab").in(document);
    selection.setInlinePoint(range.to);
    expect(selection.getInlineRange()).toEqual(range);
  });

  it("getInlineRange returns no selection", () => {
    expect(selection.getInlineRange()).toBe(undefined);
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
