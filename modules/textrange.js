// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";

export class TextRange {
  constructor(node, at, to) {
    if (node?.nodeType !== 3) {
      throw new TypeError("TextRange node must be a Text");
    }
    if (typeof at !== "number") {
      throw new TypeError("TextRange at offset must be a number");
    }
    if (typeof to !== "number") {
      throw new TypeError("TextRange to offset must be a number");
    }

    this.node = node;
    this.at = at;
    this.to = to;

    Object.freeze(this);
  }

  // Returns the given Range object as a new TextRange [TBD].
  static fromRange(range) {
    return new TextRange(
      range.at.container,
      range.at.reference,
      range.to.reference,
    );
  }

  // Returns a Range object of this TextRange [TBD].
  toRange() {
    return new Range(
      Point.fromContainerOffset(this.node, this.at),
      Point.fromContainerOffset(this.node, this.to),
    );
  }

  // Gets the given document's current selection as a new TextRange.
  static fromSelection(document) {
    if (document.getSelection().rangeCount > 0) {
      const range = document.getSelection().getRangeAt(0);

      return new TextRange(
        range.startContainer,
        range.startOffset,
        range.endOffset,
      );
    }
  }

  // Sets the given document's current selection to this TextRange.
  toSelection(document) {
    const range = document.createRange();

    range.setStart(this.node, this.at);
    range.setEnd(this.node, this.to);

    const selection = document.getSelection();

    selection.removeAllRanges();
    selection.addRange(range);
  }
}
