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

  copy() {
    return new Range(this.start.copy(), this.end.copy());
  }

  static of(start, end) {
    if (end) {
      return new Range(start, end);
    } else {
      return new Range(start, start);
    }
  }

  // TODO: remove this in favor of Builder.
  static over(element) {
    return Range.of(
      Point.of(element, element.parentNode),
      Point.of(element.nextElementSibling, element.parentNode),
    );
  }

  static atElement(element) {
    return Range.of(Point.of(element));
  }

  withStart(point) {
    return Range.of(point, this.end);
  }

  withEnd(point) {
    return Range.of(this.start, point);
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
    // Start an empty range at the given selector.
    at(selector) {
      this.func = function (document) {
        const element = document.querySelector(selector);
        return Range.of(
          Point.of(element),
          Point.of(element),
        );
      };
      return this;
    }

    // Move the start of the range to include the next sibling.
    atNext() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.end.reference === null) {
          throw new Error(`atNext end has no sibling`);
        }
        return Range.of(
          Point.of(range.end.reference.nextElementSibling, range.end.container),
          Point.of(range.end.reference.nextElementSibling, range.end.container),
        );
      };
      return this;
    }

    // Move the start of the range the end of the sibling list.
    atEnd() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        return Range.of(
          Point.of(null, range.start.container),
          Point.of(null, range.start.container),
        );
      };
      return this;
    }

    // Move the start of the range to the ith character of the jth child Node.
    atText(i = 0, j = 0) {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.start.reference.childNodes[j].nodeType !== 3) {
          throw new Error(`atText child ${j} is not a Text Node`);
        }
        return Range.of(
          Point.of(i, range.start.reference.childNodes[j]),
          Point.of(i, range.start.reference.childNodes[j]),
        );
      };
      return this;
    }

    // Extend a range to the given selector.
    to(selector) {
      const func = this.func;
      this.func = function (document) {
        const element = document.querySelector(selector);
        const range = func(document);
        return Range.of(
          range.start,
          Point.of(element),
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
        return Range.of(
          range.start,
          Point.of(range.end.reference.nextElementSibling, range.end.container),
        );
      };
      return this;
    }

    // Extend the end of the range to include all siblings.
    toEnd() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        return Range.of(
          range.start,
          Point.of(null, range.end.container),
        );
      };
      return this;
    }

    // Move the end of the range to the ith character of the jth child Node.
    toText(i = 0, j = 0) {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.end.container.nodeType === 3) {
          return Range.of(
            range.start,
            Point.of(i, range.end.container),
          );
        }
        if (range.end.reference?.nodeType === 1) {
          return Range.of(
            range.start,
            Point.of(i, range.end.reference.childNodes[j]),
          );
        }
        throw new Error(`toText needs a Text container or Element reference`);
      };
      return this;
    }

    in(document) {
      return this.func(document);
    }
  };

  static at(selector) {
    return (new Range.Builder()).at(selector);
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
