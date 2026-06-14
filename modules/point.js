// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// A Point in the DOM consists of
//
// - a `reference` node, the next sibling of the point
// - a `container` node, the immediate parent node of the point
//
// If the Point falls at the end of the child list, then `reference` is `null`.
// If `container` is a Text Node, then `reference` is an offset in its string.
// If the reference has no parent then `container` is `null`.
//

import { nodeToString } from "./document.js";

export class Point {
  constructor(reference, container) {
    if (container) {
      if (container.nodeType !== 1 && container.nodeType !== 3) {
        throw new TypeError("Point container must be Element or Text node");
      }
      if (container.nodeType === 1 && typeof reference !== "object") {
        throw new TypeError("Element container must have Node reference");
      }
      if (container.nodeType === 1 && reference && reference.parentNode !== container) {
        console.log("reference", nodeToString(reference))
        console.log("container", nodeToString(container))
        throw new TypeError(`Node reference must have parent as container`);
      }
      if (container.nodeType === 3 && typeof reference !== "number") {
        throw new TypeError("Text container must have number reference");
      }
    } else {
      if (typeof reference !== "object") {
        throw new TypeError("Containerless Point reference must be Element");
      }
    }

    this.reference = reference;
    this.container = container;

    Object.freeze(this);
  }

  // Returns a new point at the same position in a different text node.
  transpose(target) {
    if (this.container.nodeType !== 3) {
      throw new TypeError("Transposeed point must have a text container");
    }
    if (target.nodeType !== 3) {
      throw new TypeError("Point transpose must target a text node");
    }
    return new Point(Math.min(this.reference, target.nodeValue.length), target);
  }

  // Returns a new Point with the same content as `this`.
  copy() {
    return new Point(this.reference, this.container);
  }

  // Creates a Point at `reference` and infers `container` if necessary.
  static of(reference, container) {
    if (container === undefined) {
      return new Point(reference, reference.parentElement);
    } else {
      return new Point(reference, container);
    }
  }

  // Creates a Point from the given values, pushed down to the leaf.
  //
  // - If `reference` is an element, then move the point into that element.
  // - If `reference` is a text node, then move the point into its value.
  // - If the point is in a leaf, then return that, since that's the goal.
  //
  static atLeaf(reference, container) {
    if (container.nodeType === 1 && container.hasChildNodes()) {
      if (reference) {
        if (reference.nodeType === 1) {
          return Point.atLeaf(reference.firstChild, reference);
        } else {
          return Point.atLeaf(0, reference);
        }
      } else {
        if (container.lastChild.nodeType === 1) {
          return Point.atLeaf(null, container.lastChild);
        } else {
          return Point.atLeaf(
            container.lastChild.nodeValue.length,
            container.lastChild,
          );
        }
      }
    }
    return Point.of(reference, container);
  }

  static atLast(container) {
    if (container.nodeType === 1) {
      if (container.hasChildNodes()) {
        return Point.atLast(container.lastChild);
      } else {
        return Point.of(container.nextSibling, container.parentNode);
      }
    } else {
      return Point.of(container.nodeValue.length, container);
    }
  }

  static atFirst(container) {
    if (container.nodeType === 1) {
      if (container.hasChildNodes()) {
        return Point.atFirst(container.firstChild);
      } else {
        return Point.of(container, container.parentNode);
      }
    } else {
      return Point.of(0, container);
    }
  }

  withReference(reference) {
    return Point.of(reference, this.container);
  }

  withContainer(container) {
    return Point.of(this.reference, container);
  }

  static fromContainerOffset(container, offset) {
    if (container.nodeType === 1) {
      return Point.of(container.childNodes[offset] || null, container);
    } else {
      return Point.of(offset, container);
    }
  }

  toContainer() {
    return this.container;
  }

  toOffset() {
    if (this.container.nodeType === 1) {
      if (this.reference) {
        return Array.from(this.container.childNodes).indexOf(this.reference);
      } else {
        return this.container.childNodes.length;
      }
    } else {
      return this.reference;
    }
  }

  toElement() {
    if (this.container.nodeType === 1) {
      if (this.reference && this.reference.nodeType === 1) {
        return this.reference;
      } else {
        return this.container;
      }
    } else {
      return this.container.parentElement;
    }
  }

  toChildrenIndex() {
    if (this.container.nodeType === 1 && this.reference?.nodeType === 1) {
      return Array.from(this.container.children).indexOf(this.reference);
    }
    return undefined;
  }

  isInText() {
    return this.container.nodeType === 3 && typeof this.reference === "number";
  }

  isEqualTo(that) {
    return (
      this.reference === that.reference &&
      this.container === that.container
    );
  }

  toString(i = "") {
    const s = (x) => x?.outerHTML ?? x?.nodeValue ?? x;
    const c = s(this.container);
    const r = s(this.reference);
    return `${i}reference: ${r}\n${i}container: ${c}\n`;
  }
}

// Custom matcher for use with Deno expect.extend. Compare as strings.
export function toEqualPoint(context, want) {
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
