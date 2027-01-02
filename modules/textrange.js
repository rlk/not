// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";

export class TextRange {
  constructor(atNode, atOffset, toNode, toOffset) {
    if (atNode?.nodeType !== 3) {
      throw new TypeError("TextRange at node must be a Text");
    }
    if (toNode?.nodeType !== 3) {
      throw new TypeError("TextRange to node must be a Text");
    }
    if (typeof atOffset !== "number") {
      throw new TypeError("TextRange at offset must be a number");
    }
    if (typeof toOffset !== "number") {
      throw new TypeError("TextRange to offset must be a number");
    }

    this.atNode = atNode;
    this.toNode = toNode;
    this.atOffset = atOffset;
    this.toOffset = toOffset;

    Object.freeze(this);
  }

  // Returns the given Range object as a new TextRange [TBD].
  static fromRange(range) {
    return new TextRange(
      range.at.container,
      range.at.reference,
      range.to.container,
      range.to.reference,
    );
  }

  // Returns a Range object of this TextRange [TBD].
  toRange() {
    return new Range(
      Point.fromContainerOffset(this.atNode, this.atOffset),
      Point.fromContainerOffset(this.toNode, this.toOffset),
    );
  }

  // Gets the given document's current selection as a new TextRange.
  static fromSelection(document) {
    if (document.getSelection().rangeCount > 0) {
      const range = document.getSelection().getRangeAt(0);

      return new TextRange(
        range.startContainer,
        range.startOffset,
        range.endContainer,
        range.endOffset,
      );
    }
  }

  // Sets the given document's current selection to this TextRange.
  toSelection(document) {
    const range = document.createRange();

    range.setStart(this.atNode, this.atOffset);
    range.setEnd(this.toNode, this.toOffset);

    const selection = document.getSelection();

    selection.removeAllRanges();
    selection.addRange(range);
  }
}
