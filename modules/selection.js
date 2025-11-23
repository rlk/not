// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";

export function* elementSiblings(firstElement, nextElement) {
  let currentElement = firstElement;
  while (currentElement && currentElement !== nextElement) {
    yield currentElement;
    currentElement = currentElement.nextElementSibling;
  }
}

// The reference line should take on the width of the block above it.
// Therefore the line is displayed at the bottom of the point element.

// `first` is the first element of the selection.
// `next` in the next element after the selection.

export class Selection {
  constructor(document) {
    this.document = document;
    this.blockMode = true;
    this.first = undefined;
    this.next = undefined;
    this.setClasses();
  }

  inBlockMode() {
    return this.blockMode;
  }

  selected() {
    return Array.from(this.document.querySelectorAll(".selected"));
  }

  editable() {
    return Array.from(this.document.querySelectorAll("[contenteditable]"));
  }

  // Return the editable before the given editable, or the editable itself.
  previousEditableElement(element) {
    const all = this.editable();
    const index = Array.from(all).indexOf(element);

    if (index < 0 && all.length > 0) {
      return all[0];
    }
    if (index > 0) {
      return all[index - 1];
    }
    return element;
  }

  // Return the editable after the given editable, or the editable itself.
  nextEditableElement(element) {
    const all = this.editable();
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
    this.document.querySelectorAll(".selected").forEach((element) => {
      element.classList.remove("selected");
    });
  }

  setClasses() {
    console.log("first: ", this.first);
    console.log("next: ", this.next);
    if (this.first) {
      for (const element of elementSiblings(this.first, this.next)) {
        element.classList.add("selected");
      }
    }
  }

  view(first, next) {
    let view;
    if (next !== this.next) {
      view = next;
    }
    if (first !== this.first) {
      view = first;
    }
    if (view && view.scrollIntoView) {
      view.scrollIntoView({ block: "nearest" });
    }
  }

  change(first, next) {
    next = (next === undefined) ? first.nextElementSibling : next;
    this.view(first, next);
    this.clearClasses();
    this.first = first;
    this.next = next;
    this.setClasses();
  }

  up(shift) {
    if (this.first) {
      if (shift) {
        if (this.first.previousElementSibling) {
          this.change(this.first.previousElementSibling, this.next);
        }
      } else {
        if (this.first.nextElementSibling === this.next) {
          this.change(this.previousEditableElement(this.first));
        } else {
          this.change(this.selected().at(0));
        }
      }
    } else {
      this.change(this.editable().at(0));
    }
  }

  down(shift) {
    if (this.first) {
      if (shift) {
        if (this.next) {
          this.change(this.first, this.next.nextElementSibling);
        }
      } else {
        if (this.first.nextElementSibling === this.next) {
          this.change(this.nextEditableElement(this.first));
        } else {
          this.change(this.selected().at(-1));
        }
      }
    } else {
      this.change(this.editable().at(-1));
    }
  }

  deselect() {
    if (this.first) {
      this.change(this.first, this.first.nextElementSibling);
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
    if (this.first) {
      this.first.focus();
    }
  }

  // Transitions to inline selection and editing mode.
  toInlineMode(target) {
    this.clearClasses();
    this.first = target;
    this.next = target.nextElementSibling;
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

  // Returns a DOM Range from the given Point.
  createDomRangeFromPoint(point) {
    const range = this.document.createRange();
    range.setStart(point.toContainer(), point.toOffset());
    range.setEnd(point.toContainer(), point.toOffset());
    return range;
  }

  // Returns a DOM Range from the given Range.
  createDomRangeFromRange({ start, end }) {
    const range = this.document.createRange();
    range.setStart(start.toContainer(), start.toOffset());
    range.setEnd(end.toContainer(), end.toOffset());
    return range;
  }

  // Sets the DOM Selection from the given Point.
  setInlinePoint(point) {
    const selection = this.document.getSelection();
    if (point) {
      selection.removeAllRanges();
      selection.addRange(this.createDomRangeFromPoint(point));
    }
  }

  // Sets the DOM Selection from the given Range.
  setInlineRange(range) {
    const selection = this.document.getSelection();
    if (range) {
      selection.removeAllRanges();
      selection.addRange(this.createDomRangeFromRange(range));
    }
  }

  // Returns the DOM Selection as a Range.
  getInlineRange() {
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

  // Sets the block selection from the given Range.
  setBlockRange(range) {
    if (range) {
      // TODO: find the common ancestor.
      this.first = range.start.reference;
      this.next = range.end.reference;
    }
  }

  // Returns the current block selection as a Range.
  getBlockRange() {
    if (this.first) {
      return Range.from(
        Point.at(this.first.parentNode, this.first),
        Point.at(this.first.parentNode, this.next),
      );
    }
    return undefined;
  }
}
