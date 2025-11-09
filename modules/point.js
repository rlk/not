// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// A Point in the DOM consists of
//
// - a `container` node, the immediate parent node of the point
// - a `reference` node, the next sibling of the point
//
// If the Point falls at the end of the child list, then `reference` is `null`.
// If `container` is a Text Node, then `reference` is an offset in its string.
//
export class Point {
  constructor(container, reference) {
    if (container.nodeType !== 1 && container.nodeType !== 3) {
      throw new TypeError("Point container must be Element or Text node");
    }
    if (container.nodeType === 1 && typeof reference !== "object") {
      throw new TypeError("Element container must have Element reference");
    }
    if (container.nodeType === 3 && typeof reference !== "number") {
      throw new TypeError("Text container must have number reference");
    }

    this.container = container;
    this.reference = reference;

    Object.freeze(this);
  }

  // Creates a Point with directly supplied `container` and `reference` nodes.
  static at(container, reference) {
    return new Point(container, reference);
  }

  copy() {
    return Point.at(this.container, this.reference);
  }

  // Creates a Point from the given values, pushed down to the leaf.
  //
  // - If `reference` is an element, then move the point into that element.
  // - If `reference` is a text node, then move the point into its value.
  // - If the point is in a leaf, then return that, since that's the goal.
  //
  static atLeaf(container, reference) {
    if (container.nodeType === 1 && container.hasChildNodes()) {
      if (reference) {
        if (reference.nodeType === 1) {
          return Point.atLeaf(reference, reference.firstChild);
        } else {
          return Point.atLeaf(reference, 0);
        }
      } else {
        if (container.lastChild.nodeType === 1) {
          return Point.atLeaf(container.lastChild, null);
        } else {
          return Point.atLeaf(
            container.lastChild,
            container.lastChild.nodeValue.length,
          );
        }
      }
    }
    return Point.at(container, reference);
  }

  // Creates a point from a `container` node and `offset` within it. Uses the
  // node type to interpret offset, as in a Web API Range.
  static fromContainerOffset(container, offset) {
    if (container.nodeType === 1) {
      return Point.at(container, container.childNodes[offset] || null);
    } else {
      return Point.at(container, offset);
    }
  }

  // Creates a Point with CSS selectors for `container` and `reference`.
  static fromQuery(document, containerSelector, referenceSelector) {
    return Point.at(
      document.querySelector(containerSelector),
      document.querySelector(referenceSelector),
    );
  }

  // Creates a point with `reference` given by a child index into `container`.
  static fromQueryIndex(document, containerSelector, index) {
    return Point.at(
      document.querySelector(containerSelector),
      document.querySelector(containerSelector).childNodes.item(index),
    );
  }

  // Creates a point with `container` given by selector and child index, and
  // with `reference` given by offset. This may be a Point within a Text Node.
  static fromQueryIndexOffset(document, containerSelector, index, offset) {
    return Point.at(
      document.querySelector(containerSelector).childNodes.item(index),
      offset,
    );
  }

  withContainer(container) {
    return Point.at(container, this.reference);
  }

  withReference(reference) {
    return Point.at(this.container, reference);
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

  isInText() {
    return this.container.nodeType === 3 && typeof this.reference === "number";
  }

  equals(that) {
    return this.container === that.container &&
      this.reference === that.reference;
  }

  next() {
    if (typeof this.reference === "object") {
      if (this.reference.hasChildNodes()) {
        return Point.at(this.reference, this.reference.firstChild);
      }
      if (this.reference.nextSibling) {
        return Point.at(this.container, this.reference.nextSibling);
      }

      let point = this.copy();
      while (
        point.reference.nextSibling === null &&
        point.container.parentNode.nodeType === 1
      ) {
        point = Point.at(point.container.parentNode, point.container);
      }
      return Point.at(point.container, point.reference.nextSibling);
    } else {
      throw new Error("Cannot advance a Text point.");
    }
  }

  *traverse() {
    for (let point = this.copy(); point.reference; point = point.next()) {
      yield point;
    }
  }

  toString(i = "") {
    const s = (x) => x?.outerHTML || x?.nodeValue || x;
    const c = s(this.container);
    const r = s(this.reference);
    return `${i}container: ${c}\n${i}reference: ${r}\n`;
  }
}

// Custom matcher for use with Deno expect.extend.
export function toEqualPoint(context, want) {
  const a = context.value.toString("  ");
  const b = want.toString("  ");
  if (context.value.equals(want)) {
    return { message: () => `Expected\n${a}to not equal\n${b}`, pass: true };
  } else {
    return { message: () => `Expected\n${a}to equal\n${b}`, pass: false };
  }
}
