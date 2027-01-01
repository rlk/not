// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";

export class NodeRange {
  constructor(atNode, atNext, toNode, toNext) {
    if (atNode?.nodeType !== 1) {
      throw new TypeError("NodeRange atNode must be an Element");
    }
    if (toNode?.nodeType !== 1) {
      throw new TypeError("NodeRange toNode must be an Element");
    }
    if (atNext && atNext.nodeType !== 1 && atNext.nodeType !== 3) {
      throw new TypeError("NodeRange atNext must be an Element, Text, or null");
    }
    if (toNext && toNext.nodeType !== 1 && toNext.nodeType !== 3) {
      throw new TypeError("NodeRange toNext must be an Element, Text, or null");
    }
    if (atNext && atNext.parentNode != atNode) {
      throw new TypeError("NodeRange atNext parent must equal atNode");
    }
    if (toNext && toNext.parentNode != toNode) {
      throw new TypeError("NodeRange toNext parent must equal toNode");
    }

    this.atNode = atNode;
    this.atNext = atNext;
    this.toNode = toNode;
    this.toNext = toNext;

    Object.freeze(this);
  }

  // Returns the given Range object as a new NodeRange [TBD].
  static fromRange(range) {
    return new NodeRange(
      range.at.container,
      range.at.reference,
      range.to.container,
      range.to.reference,
    );
  }

  // Returns a Range object of this NodeRange [TBD].
  toRange() {
    return new Range(
      new Point(this.atNode, this.atNext),
      new Point(this.toNode, this.toNext),
    );
  }

  // Gets the given document's current selection as a new NodeRange.
  static fromSelection(document) {
    if (document.getSelection().rangeCount > 0) {
      const range = document.getSelection().getRangeAt(0);

      return new NodeRange(
        range.startContainer,
        range.startContainer.childNodes[range.startOffset],
        range.endContainer,
        range.endContainer.childNodes[range.endOffset],
      );
    }
  }

  // Sets the given document's current selection to this NodeRange.
  toSelection(document) {
    const range = document.createRange();

    range.setStart(
      this.atNode,
      this.atNext
        ? Array.from(this.atNode.childNodes).indexOf(this.atNext)
        : this.atNode.childNodes.length,
    );
    range.setEnd(
      this.toNode,
      this.toNext
        ? Array.from(this.toNode.childNodes).indexOf(this.toNext)
        : this.toNode.childNodes.length,
    );

    const selection = document.getSelection();

    selection.removeAllRanges();
    selection.addRange(range);
  }
}
