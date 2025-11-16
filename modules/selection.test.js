// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, beforeEach, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Point } from "./point.js";
import { Range } from "./range.js";
import { Selection } from "./selection.js";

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

  it("starts in block mode", () => {
    expect(selection.inBlockMode()).toBe(true);
  });

  it("starts with point undefined", () => {
    expect(selection.point).toBe(undefined);
  });

  it("starts with empty selection", () => {
    expect(selection.selection).toEqual([]);
  });

  it("handles up with point undefined", () => {
    selection.up(false);

    expect(selection.point).toBe(a);
    expect(selection.editables().map((e) => e.classList.contains("point")))
      .toEqual([true, false, false, false]);
  });

  it("handles down with point undefined", () => {
    selection.down(false);

    expect(selection.point).toBe(d);
    expect(selection.editables().map((e) => e.classList.contains("point")))
      .toEqual([false, false, false, true]);
  });

  it("moves down", () => {
    selection.up(false);
    selection.down(false);

    expect(selection.point).toBe(b);
    expect(selection.editables().map((e) => e.classList.contains("point")))
      .toEqual([false, true, false, false]);
  });

  it("moves up", () => {
    selection.down(false);
    selection.up(false);

    expect(selection.point).toBe(c);
    expect(selection.editables().map((e) => e.classList.contains("point")))
      .toEqual([false, false, true, false]);
  });

  it("selects down", () => {
    selection.up(false);

    selection.down(true);
    expect(selection.selection).toEqual([b]);
    expect(selection.editables().map((e) => e.classList.contains("selection")))
      .toEqual([false, true, false, false]);

    selection.down(true);
    expect(selection.selection).toEqual([b, c]);
    expect(selection.editables().map((e) => e.classList.contains("selection")))
      .toEqual([false, true, true, false]);
  });

  it("selects up", () => {
    selection.down(false);

    selection.up(true);
    expect(selection.selection).toEqual([d]);
    expect(selection.editables().map((e) => e.classList.contains("selection")))
      .toEqual([false, false, false, true]);

    selection.up(true);
    expect(selection.selection).toEqual([c, d]);
    expect(selection.editables().map((e) => e.classList.contains("selection")))
      .toEqual([false, false, true, true]);
  });

  it("deselects down", () => {
    selection.up(false);
    selection.down(true);
    selection.down(false);

    expect(selection.selection).toEqual([]);
    expect(selection.point).toBe(b);
  });

  it("deselects up", () => {
    selection.down(false);
    selection.up(true);
    selection.up(false);

    expect(selection.selection).toEqual([]);
    expect(selection.point).toBe(c);
  });

  it("elementBefore works", () => {
    expect(selection.elementBefore(b)).toBe(a);
  });

  it("elementBefore handles non-editable", () => {
    expect(selection.elementBefore(e)).toBe(a);
  });

  it("elementBefore handles empty document", () => {
    const selection = new Selection(parse("<p></p>"));
    expect(selection.elementBefore(e)).toBe(e);
  });

  it("elementAfter works", () => {
    expect(selection.elementAfter(b)).toBe(c);
  });

  it("elementAfter handles non-editable", () => {
    expect(selection.elementAfter(e)).toBe(a);
  });

  it("elementAfter handles empty document", () => {
    const selection = new Selection(parse("<p></p>"));
    expect(selection.elementAfter(e)).toBe(e);
  });

  it("getRange returns no selection", () => {
    expect(selection.getRange()).toBe(undefined);
  });

  it("setRange works", () => {
    const range = Range.from(
      Point.at(document.body, a),
      Point.at(document.body, b),
    );
    selection.setRange(range);
    expect(selection.getRange()).toEqual(range);
  });

  it("setRange works", () => {
    const range = Range.at(Point.at(document.body, a));
    selection.setPoint(range.end);
    expect(selection.getRange()).toEqual(range);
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
