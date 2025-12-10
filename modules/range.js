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

  // TODO: rename this to "of"
  static from(start, end) {
    return new Range(start, end);
  }

  // TODO: remove this in favor of Builder.
  static of(point) {
    return Range.from(point, point);
  }

  // TODO: remove this in favor of Builder.
  static over(element) {
    return Range.from(
      Point.of(element.parentNode, element),
      Point.of(element.parentNode, element.nextElementSibling),
    );
  }

  // TODO: remove this in favor of Builder.
  static at(element) {
    return Range.of(Point.of(element.parentNode, element));
  }

  // TODO: remove this in favor of Builder.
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
      throw new Error(`Range end point containers do not match`);
    }
    yield* siblingNodes(this.start.reference, this.end.reference);
  }

  *siblings() {
    if (this.start.container !== this.end.container) {
      throw new Error(`Range end point containers do not match`);
    }
    yield* siblings(this.start.reference, this.end.reference);
  }

  static Builder = class {
    // Start a builder with an empty range at the given selector.
    constructor(selector) {
      this.func = function (document) {
        return Range.from(
          Point.at(document.querySelector(selector)),
          Point.at(document.querySelector(selector)),
        );
      };
    }

    // Move the start of the range to the child Element at the given offset.
    atChild(i) {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.start.reference.nodeType !== 1) {
          throw new Error(`atChild start is not an Element`);
        }
        if (range.start.reference.children.length <= i) {
          throw new Error(`atChild start does not have child ${i}`);
        }
        return Range.from(
          Point.of(range.start.reference, range.start.reference.children[i]),
          Point.of(range.start.reference, range.start.reference.children[i]),
        );
      };
      return this;
    }

    // Move the start of the range to the contained Text at the given offset.
    atOffset(i) {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.start.reference.firstChild.nodeType !== 3) {
          throw new Error(`atOffset start child is not a Text`);
        }
        return Range.from(
          Point.of(range.start.reference.firstChild, i),
          Point.of(range.start.reference.firstChild, i),
        );
      };
      return this;
    }

    // Move the end of the range into a textNode at the given offset.
    toOffset(i) {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.end.container.nodeType !== 3) {
          throw new Error(`toOffset end is not a Text`);
        }
        return Range.from(
          range.start,
          Point.of(range.end.container, i),
        );
      };
      return this;
    }

    // Extend the end of the range to include the next sibling.
    toNext() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.end.reference === null) {
          throw new Error(`toNext end has no sibling`);
        }
        return Range.from(
          range.start,
          Point.of(
            range.end.container,
            range.end.reference.nextElementSibling,
          ),
        );
      };
      return this;
    }

    // Extend the end of the range to include all siblings.
    toEnd() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        return Range.from(
          range.start,
          Point.of(range.start.container, null),
        );
      };
      return this;
    }

    build(document) {
      return this.func(document);
    }
  };

  static builder(selector) {
    return new Range.Builder(selector);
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
