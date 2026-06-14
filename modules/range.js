// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { siblingNodes, siblings } from "./document.js";

// A Range over the DOM consists of `at` and `to` Points.
export class Range {
  constructor(at, to) {
    this.at = at;
    this.to = to;

    Object.freeze(this);
  }

  copy() {
    return new Range(this.at.copy(), this.to.copy());
  }

  collapse() {
    return new Range(this.at.copy(), this.at.copy());
  }

  transpose(target) {
    return new Range(this.at.transpose(target), this.to.transpose(target));
  }

  expand() {
    const next = this.at.reference.nextElementSibling;
    return this.isEmpty() ? this.withTo(this.to.withReference(next)) : this;
  }

  static of(at, to) {
    if (to) {
      return new Range(at, to);
    } else {
      return new Range(at, at);
    }
  }

  static over(element) {
    return Range.of(
      Point.of(element, element.parentNode),
      Point.of(element.nextElementSibling, element.parentNode),
    );
  }

  static mapAt(range) {
    return {
      reference: (fun) =>
        range ? Range.at(fun(range.at.reference)) : undefined,
      container: (fun) =>
        range ? Range.at(fun(range.at.container)) : undefined,
    };
  }

  static mapTo(range) {
    return {
      reference: (fun) =>
        range ? Range.at(fun(range.to.reference)) : undefined,
      container: (fun) =>
        range ? Range.at(fun(range.to.container)) : undefined,
    };
  }

  withAt(point) {
    return Range.of(point, this.to);
  }

  withTo(point) {
    return Range.of(this.at, point);
  }

  isEmpty() {
    return this.at.container === this.to.container &&
      this.at.reference === this.to.reference;
  }

  isSingle() {
    return this.at.container === this.to.container &&
      this.at.reference.nextElementSibling === this.to.reference;
  }

  isAllSiblings() {
    return this.at.container === this.to.container &&
      !this.at.reference.previousElementSibling && !this.to.reference;
  }

  isInText() {
    return this.at.container === this.to.container &&
      this.at.isInText() && this.to.isInText();
  }

  isEqualTo(that) {
    return (
      (this.at === that.at || this.at.isEqualTo(that.at)) &&
      (this.to === that.to || this.to.isEqualTo(that.to))
    );
  }

  toString(i = "") {
    const s = this.at.toString(i + "  ");
    const e = this.to.toString(i + "  ");
    if (s === e) {
      return `${i}at:\n${s}`;
    } else {
      return `${i}at:\n${s}${i}to:\n${e}`;
    }
  }

  *siblingNodes() {
    if (this.at.container !== this.to.container) {
      throw new Error(`Range containers do not match`);
    }
    yield* siblingNodes(this.at.reference, this.to.reference);
  }

  *siblings() {
    if (this.at.container !== this.to.container) {
      throw new Error(`Range containers do not match`);
    }
    yield* siblings(this.at.reference, this.to.reference);
  }

  static Builder = class {
    // Start an empty range at the given selector.
    at(selector) {
      this.func = function (document) {
        const element = document.querySelector(selector);
        if (element === null) {
          throw new Error(`element ${selector} not found`);
        }
        return Range.of(
          Point.of(element),
          Point.of(element),
        );
      };
      return this;
    }

    // Move the `at` of the range to include the next sibling.
    atNext() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.to.reference === null) {
          throw new Error(`atNext with no sibling`);
        }
        return Range.of(
          Point.of(range.to.reference.nextElementSibling, range.to.container),
          Point.of(range.to.reference.nextElementSibling, range.to.container),
        );
      };
      return this;
    }

    // Move the `at` of the range to the end of the sibling list.
    atEnd() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        return Range.of(
          Point.of(null, range.at.container),
          Point.of(null, range.at.container),
        );
      };
      return this;
    }

    // Move the `at` of the range to the ith character of the jth child Node.
    atText(i = 0, j = 0) {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.at.reference.childNodes[j].nodeType !== 3) {
          throw new Error(`atText child ${j} is not a Text Node`);
        }
        return Range.of(
          Point.of(i, range.at.reference.childNodes[j]),
          Point.of(i, range.at.reference.childNodes[j]),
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
          range.at,
          Point.of(element),
        );
      };
      return this;
    }

    // Extend the `to` of the range to include the next sibling.
    toNext() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.to.reference === null) {
          throw new Error(`toNext with no sibling`);
        }
        return Range.of(
          range.at,
          Point.of(range.to.reference.nextElementSibling, range.to.container),
        );
      };
      return this;
    }

    // Extend the `to` of the range to include all siblings.
    toEnd() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        return Range.of(
          range.at,
          Point.of(null, range.to.container),
        );
      };
      return this;
    }

    // Move the `to` of the range to the ith character of the jth child Node.
    toText(i = 0, j = 0) {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.to.container.nodeType === 3) {
          return Range.of(
            range.at,
            Point.of(i, range.to.container),
          );
        }
        if (range.to.reference?.nodeType === 1) {
          return Range.of(
            range.at,
            Point.of(i, range.to.reference.childNodes[j]),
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

  static at(where) {
    if (where) {
      if (typeof where === "string") {
        return (new Range.Builder()).at(where);
      }
      return Range.of(Point.of(where));
    }
    return undefined;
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
