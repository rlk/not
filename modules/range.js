// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";

// A Range over the DOM consists of `start` and `end` Points.
export class Range {
  constructor(start, end) {
    this.start = start;
    this.end = end;

    Object.freeze(this);
  }

  static from(start, end) {
    return new Range(start, end);
  }

  static of(point) {
    return Range.from(point, point);
  }

  static at(element) {
    return Range.of(Point.of(element.parentNode, element));
  }

  static over(element) {
    return Range.from(
      Point.of(element.parentNode, element),
      Point.of(element.parentNode, element.nextElementSibling),
    );
  }

  copy() {
    return Range.from(this.start.copy(), this.end.copy());
  }

  withStart(point) {
    return Range.from(point, this.end);
  }

  withEnd(point) {
    return Range.from(this.start, point);
  }

  isEmpty() {
    return this.start.container === this.end.container &&
      this.start.reference === this.end.reference;
  }

  isInText() {
    return this.start.container === this.end.container &&
      this.start.isInText() && this.end.isInText();
  }

  isAllSiblings() {
    return this.start.container === this.end.container &&
      !this.start.reference.previousElementSibling && !this.end.reference;
  }

  equals(that) {
    return this.start.equals(that.start) && this.end.equals(that.end);
  }

  toString(i = "") {
    const s = this.start.toString(i + "  ");
    const e = this.end.toString(i + "  ");
    return `${i}start:\n${s}${i}end:\n${e}`;
  }

  *siblings() {
    if (this.start.container !== this.end.container) {
      throw new Error("Range end point containers do not match");
    }
    let current = this.start.reference;
    while (current && current !== this.end.reference) {
      yield current;
      current = current.nextSibling;
    }
  }

  *elementSiblings() {
    if (this.start.container !== this.end.container) {
      throw new Error("Range end point containers do not match");
    }
    let current = this.start.reference;
    while (current && current !== this.end.reference) {
      yield current;
      current = current.nextElementSibling;
    }
  }

  *elementSiblingsMatching(matcher) {
    if (this.start.container !== this.end.container) {
      throw new Error("Range end point containers do not match");
    }
    let current = this.start.reference;
    while (current && current !== this.end.reference) {
      if (matcher(current)) {
        yield current;
      }
      current = current.nextElementSibling;
    }
  }
}

// Custom matcher for use with Deno expect.extend.
export function toEqualRange(context, want) {
  const a = context.value.toString("  ");
  const b = want.toString("  ");
  if (context.value.equals(want)) {
    return { message: () => `Expected\n${a}to not equal\n${b}`, pass: true };
  } else {
    return { message: () => `Expected\n${a}to equal\n${b}`, pass: false };
  }
}
