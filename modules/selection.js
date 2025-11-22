// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";

// The reference line should take on the width of the block above it.
// Therefore the line is displayed at the bottom of the point element.

// - If point is set then selection is empty.
// - If selection is non-empty then point is `undefined`.
// - Unset point with empty selection IS a well-defined state.

export class Selection {
  constructor(document) {
    this.document = document;
    this.blockMode = true;
    this.point = undefined;
    this.selection = [];
    this.setClasses();
  }

  inBlockMode() {
    return this.blockMode;
  }

  editables() {
    return Array.from(this.document.querySelectorAll("[contenteditable]"));
  }

  elementBefore(element) {
    const all = this.editables();
    const index = Array.from(all).indexOf(element);

    if (index < 0 && all.length > 0) {
      return all[0];
    }
    if (index > 0) {
      return all[index - 1];
    }
    return element;
  }

  elementAfter(element) {
    const all = this.editables();
    const index = Array.from(all).indexOf(element);

    if (index < 0 && all.length > 0) {
      return all[0];
    }
    if (index < all.length - 1) {
      return all[index + 1];
    }
    return element;
  }

  clearClasses() {
    this.document.querySelectorAll(".point").forEach((node) => {
      node.classList.remove("point");
    });
    this.document.querySelectorAll(".selection").forEach((node) => {
      node.classList.remove("selection");
    });
  }

  setClasses() {
    if (this.point) {
      this.point.classList.add("point");
    }
    this.selection.forEach((element) => {
      element.classList.add("selection");
    });
  }

  change(point, selection) {
    this.clearClasses();
    this.point = point;
    this.selection = selection;
    this.setClasses();
  }

  up(shift) {
    const first = this.selection.at(0);
    if (shift) {
      if (this.point) {
        this.change(undefined, [this.point]);
      } else if (first) {
        this.change(undefined, [this.elementBefore(first), ...this.selection]);
      }
    } else {
      if (this.point) {
        this.change(this.elementBefore(this.point), []);
      } else if (first) {
        this.change(this.elementBefore(first), []);
      } else {
        this.change(this.editables().at(0), []);
      }
    }
  }

  down(shift) {
    const last = this.selection.at(-1);
    if (shift) {
      if (this.point) {
        this.change(undefined, [this.elementAfter(this.point)]);
      } else if (last) {
        this.change(undefined, [...this.selection, this.elementAfter(last)]);
      }
    } else {
      if (this.point) {
        this.change(this.elementAfter(this.point), []);
      } else if (last) {
        this.change(last, []);
      } else {
        this.change(this.editables().at(-1), []);
      }
    }
  }

  blur() {
    if (
      this.document.activeElement != this.document.body &&
      this.document.activeElemert != this.document.documentElement
    ) {
      this.document.activeElement.blur();
    }
  }

  focus() {
    if (this.point) {
      this.point.focus();
    }
  }

  // Transitions to inline selection and editing mode.
  toInlineMode(target) {
    this.clearClasses();
    this.point = target;
    this.blockMode = false;
    console.log("To INLINE mode");
  }

  // Transitions to block selection and editing mode.
  toBlockMode(_) {
    this.setClasses();
    this.document.getSelection().removeAllRanges();
    this.blockMode = true;
    console.log("To BLOCK mode");
  }

  getBlockRange() {
    if (this.point) {
      const reference = this.elementAfter(this.point);
      return Range.at(
        Point.at(reference.parentNode, reference),
      );
    }
  }

  // Returns a DOM Range from the given Range.
  createRangeFromRange({ start, end }) {
    const range = this.document.createRange();
    range.setStart(start.toContainer(), start.toOffset());
    range.setEnd(end.toContainer(), end.toOffset());
    return range;
  }

  // Returns a DOM Range from the given Point.
  createRangeFromPoint(point) {
    const range = this.document.createRange();
    range.setStart(point.toContainer(), point.toOffset());
    range.setEnd(point.toContainer(), point.toOffset());
    return range;
  }

  // Sets the DOM Selection from the given Range.
  setRange(range) {
    if (range) {
      this.document.getSelection().removeAllRanges();
      this.document.getSelection().addRange(this.createRangeFromRange(range));
    }
  }

  // Sets the DOM Selection from the given Point.
  setPoint(point) {
    if (point) {
      this.document.getSelection().removeAllRanges();
      this.document.getSelection().addRange(this.createRangeFromPoint(point));
    }
  }

  // Returns the DOM Selection in the form of a Range.
  getRange() {
    if (this.document.getSelection().rangeCount > 0) {
      const range = this.document.getSelection().getRangeAt(0);
      return Range.from(
        Point.fromContainerOffset(range.startContainer, range.startOffset),
        Point.fromContainerOffset(range.endContainer, range.endOffset),
      );
    } else {
      return undefined;
    }
  }
}
