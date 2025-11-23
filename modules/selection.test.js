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
    <p contenteditable="plaintext-only">A</p>
    <p contenteditable="plaintext-only">B</p>
    <p contenteditable="plaintext-only">C</p>
    <p contenteditable="plaintext-only">D</p>
    <p>E</p>
  `;
  let document;
  let a;
  let b;
  let c;
  let d;
  let e;
  let selection;

  beforeAll(() => {
    document = parse(html);
    a = document.querySelectorAll("p")[0];
    b = document.querySelectorAll("p")[1];
    c = document.querySelectorAll("p")[2];
    d = document.querySelectorAll("p")[3];
    e = document.querySelectorAll("p")[4];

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

  it("previousEditableElement works", () => {
    expect(selection.previousEditableElement(b)).toBe(a);
  });

  it("nextEditableElement works", () => {
    expect(selection.nextEditableElement(b)).toBe(c);
  });

  it("previousEditableElement handles non-editable", () => {
    expect(selection.previousEditableElement(e)).toBe(a);
  });

  it("nextEditableElement handles non-editable", () => {
    expect(selection.nextEditableElement(e)).toBe(a);
  });

  it("previousEditableElement punts on empty document", () => {
    const selection = new Selection(parse("<p></p>"));
    expect(selection.previousEditableElement(e)).toBe(e);
  });

  it("nextEditableElement punts on empty document", () => {
    const selection = new Selection(parse("<p></p>"));
    expect(selection.nextEditableElement(e)).toBe(e);
  });

  it("sets classes", () => {
    // expect(selection.editable().map((x) => x.classList.contains("selected")))
    //   .toEqual([false, false, true, false]);
  });

  it("returns down on undefined range", () => {
    const state = selection.down(undefined, false);
    expect(state.range).toEqualRange(Range.from(Point.of(d), Point.of(e)));
  });

  it("returns up on undefined range", () => {
    const state = selection.up(undefined, false);
    expect(state.range).toEqualRange(Range.from(Point.of(a), Point.of(b)));
  });

  it("moves down", () => {
    const state = selection.down(Range.from(Point.of(a), Point.of(b)), false);
    expect(state.range).toEqualRange(Range.from(Point.of(b), Point.of(c)));
  });

  it("moves up", () => {
    const state = selection.up(Range.from(Point.of(b), Point.of(c)), false);
    expect(state.range).toEqualRange(Range.from(Point.of(a), Point.of(b)));
  });

  it("selects down", () => {
    const state = selection.down(Range.from(Point.of(a), Point.of(b)), true);
    expect(state.range).toEqualRange(Range.from(Point.of(a), Point.of(c)));
  });

  it("selects up", () => {
    const state = selection.up(Range.from(Point.of(b), Point.of(c)), true);
    expect(state.range).toEqualRange(Range.from(Point.of(a), Point.of(c)));
  });

  it("deselects down", () => {
    const state = selection.down(Range.from(Point.of(a), Point.of(c)), false);
    expect(state.range).toEqualRange(Range.from(Point.of(b), Point.of(c)));
  });

  it("deselects up", () => {
    const state = selection.up(Range.from(Point.of(a), Point.of(c)), false);
    expect(state.range).toEqualRange(Range.from(Point.of(a), Point.of(b)));
  });

  it("getRange returns no selection", () => {
    expect(selection.getInlineRange()).toBe(undefined);
  });

  it("setRange works", () => {
    const range = Range.from(
      Point.at(document.body, a),
      Point.at(document.body, b),
    );
    selection.setInlineRange(range);
    expect(selection.getInlineRange()).toEqual(range);
  });

  it("setPoint works", () => {
    const range = Range.at(Point.at(document.body, a));
    selection.setInlinePoint(range.end);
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
