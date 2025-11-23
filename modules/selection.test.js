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

  it("handles up with point undefined", () => {
    selection.up(false);

    expect(selection.first).toBe(a);
    expect(selection.next).toBe(b);
    expect(selection.editable().map((x) => x.classList.contains("selected")))
      .toEqual([true, false, false, false]);
  });

  it("handles down with point undefined", () => {
    selection.down(false);

    expect(selection.first).toBe(d);
    expect(selection.next).toBe(e);
    expect(selection.editable().map((x) => x.classList.contains("selected")))
      .toEqual([false, false, false, true]);
  });

  it("moves down", () => {
    selection.up(false);
    selection.down(false);

    expect(selection.first).toBe(b);
    expect(selection.next).toBe(c);
    expect(selection.editable().map((x) => x.classList.contains("selected")))
      .toEqual([false, true, false, false]);
  });

  it("moves up", () => {
    selection.down(false);
    selection.up(false);

    expect(selection.first).toBe(c);
    expect(selection.next).toBe(d);
    expect(selection.editable().map((x) => x.classList.contains("selected")))
      .toEqual([false, false, true, false]);
  });

  it("selects down", () => {
    selection.up(false);

    selection.down(true);
    expect(selection.first).toBe(a);
    expect(selection.next).toBe(c);
    expect(selection.editable().map((x) => x.classList.contains("selected")))
      .toEqual([true, true, false, false]);

    selection.down(true);
    expect(selection.first).toBe(a);
    expect(selection.next).toBe(d);
    expect(selection.editable().map((x) => x.classList.contains("selected")))
      .toEqual([true, true, true, false]);
  });

  it("selects up", () => {
    selection.down(false);

    selection.up(true);
    expect(selection.first).toBe(c);
    expect(selection.next).toBe(e);
    expect(selection.editable().map((x) => x.classList.contains("selected")))
      .toEqual([false, false, true, true]);

    selection.up(true);
    expect(selection.first).toBe(b);
    expect(selection.next).toBe(e);
    expect(selection.editable().map((x) => x.classList.contains("selected")))
      .toEqual([false, true, true, true]);
  });

  it("deselects down", () => {
    selection.up(false);
    selection.down(true);
    selection.down(false);

    expect(selection.first).toBe(b);
    expect(selection.next).toBe(c);
  });

  it("deselects up", () => {
    selection.down(false);
    selection.up(true);
    selection.up(false);

    expect(selection.first).toBe(c);
    expect(selection.next).toBe(d);
  });

  it("blur calls blur", () => {
    let calls = 0;
    a.blur = function() { calls++; }

    document.activeElement = a;
    selection.blur();

    expect(calls).toBe(1);
  });

  it("focus calls focus", () => {
    let calls = 0;
    a.focus = function() { calls++; }

    selection.first = a;
    selection.focus();

    expect(calls).toBe(1);
  });

  it("transitions to inline", () => {
    selection.toInlineMode(a);

    expect(selection.inBlockMode()).toBe(false);
    expect(selection.first).toBe(a);

    expect(document.querySelectorAll(".selected").length).toBe(0);
  });

  it("transitions to block", () => {
    selection.toInlineMode(a);
    selection.toBlockMode();

    expect(selection.inBlockMode()).toBe(true);
    expect(selection.first).toBe(a);

    expect(document.querySelectorAll(".selected").length).toBe(1);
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
