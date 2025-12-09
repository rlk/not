// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { siblingNodes, siblings } from "./document.js";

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

  static over(element) {
    return Range.from(
      Point.of(element.parentNode, element),
      Point.of(element.parentNode, element.nextElementSibling),
    );
  }

  static at(element) {
    return Range.of(Point.of(element.parentNode, element));
  }

  static toLast(first) {
    return Range.from(
      Point.of(first.parentNode, first),
      Point.of(first.parentNode, null),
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

  isAllSiblings() {
    return this.start.container === this.end.container &&
      !this.start.reference.previousElementSibling && !this.end.reference;
  }

  isInText() {
    return this.start.container === this.end.container &&
      this.start.isInText() && this.end.isInText();
  }

  toString(i = "") {
    const s = this.start.toString(i + "  ");
    const e = this.end.toString(i + "  ");
    return `${i}start:\n${s}${i}end:\n${e}`;
  }

  *siblingNodes() {
    if (this.start.container !== this.end.container) {
      throw new Error("Range end point containers do not match");
    }
    yield* siblingNodes(this.start.reference, this.end.reference);
  }

  *siblings() {
    if (this.start.container !== this.end.container) {
      throw new Error("Range end point containers do not match");
    }
    yield* siblings(this.start.reference, this.end.reference);
  }
}

// Custom matcher for use with Deno expect.extend. Compare as strings.
export function toEqualRange(context, want) {
  const a = context.value
    .toString().replace(/>\s+</g, "><");
  const b = want
    .toString().replace(/>\s+</g, "><");

  if (a === b) {
    return { message: () => `Expected\n${a}to not equal\n${b}`, pass: true };
  } else {
    return { message: () => `Expected\n${a}to equal\n${b}`, pass: false };
  }
}
