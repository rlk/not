// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";
import {
  listTags,
  nextMatch,
  previousMatch,
  selectableTags,
  siblings,
} from "./document.js";

const selectableSelector = "body, li, td, tr";
const editableSelector = "[contenteditable]";

// TODO: move these to document.
export function isSelectable(element) {
  return selectableTags.has(element?.nodeName);
}

export function isList(element) {
  return listTags.has(element?.nodeName);
}

export function isEditable(element) {
  return element?.attributes?.getNamedItem("contenteditable");
}

function select(first, next) {
  if (first) {
    next = (next === undefined) ? first : next;

    if (next !== null && first.parentElement != next.parentElement) {
      throw new Error("state first and next elements must be siblings");
    }
    if (!isSelectable(first)) {
      throw new Error("state first element must be selectable");
    }
    if (next !== null && !isSelectable(next)) {
      throw new Error("state next element must be selectable (or null)");
    }

    return Range.of(
      Point.of(first, first.parentNode),
      Point.of(next, first.parentNode),
    );
  }
}

export class Selection {
  constructor(document) {
    this.document = document;
    this.first = document.body;
    this.next = document.body;
    this.setClasses();
  }

  allSelected() {
    return Array.from(this.document.querySelectorAll(".selected"));
  }

  allSelectable() {
    return Array.from(this.document.querySelectorAll(selectableSelector));
  }

  allEditable() {
    return Array.from(this.document.querySelectorAll(editableSelector));
  }

  clearClasses() {
    this.document.querySelectorAll(".selected").forEach((element) => {
      element.classList.remove("selected");
    });
    this.document.querySelectorAll(".current").forEach((element) => {
      element.classList.remove("current");
    });
    this.document.querySelectorAll(".editable").forEach((element) => {
      element.classList.remove("editable");
    });
  }

  setClasses() {
    if (this.first) {
      if (this.first === this.next) {
        const editable = this.first.querySelector(editableSelector);
        if (editable) {
          editable.classList.add("editable");
        }
        this.first.classList.add("current");
      } else {
        siblings(this.first, this.next).forEach((element) => {
          element.classList.add("selected");
        });
      }
    }
  }

  moveNext(range) {
    if (range.isEmpty()) {
      return select(nextMatch(range.at.reference, isSelectable));
    } else {
      return select(this.allSelected().at(-1));
    }
  }

  movePrevious(range) {
    return select(previousMatch(range.at.reference, isSelectable));
  }

  moveOut(range) {
    const jump = previousMatch(range.at.container, isSelectable);
    if (jump) {
      return select(jump);
    }
  }

  jumpNext(range) {
    const jump = range.at.reference.nextElementSibling;
    if (jump) {
      return select(jump);
    }
  }

  jumpPrevious(range) {
    const jump = range.at.reference.previousElementSibling;
    if (jump) {
      return select(jump);
    }
  }

  selectNext(range) {
    const first = range.at.reference;
    const next = range.to.reference;

    if (next) {
      if (range.isEmpty()) {
        const selectable = nextMatch(first, isSelectable);
        return select(
          selectable,
          selectable.nextElementSibling,
        );
      } else {
        return select(first, next.nextElementSibling);
      }
    }
  }

  selectPrevious(range) {
    const first = range.at.reference;
    const next = range.to.reference;

    if (range.isEmpty()) {
      return select(first, first.nextElementSibling);
    } else {
      return select(first.previousElementSibling, next);
    }
  }

  scrollTo(target, alignment = "nearest") {
    if (target) {
      if (target.children.length > 0) {
        target.children[0].scrollIntoView({ block: alignment });
      } else {
        target.scrollIntoView({ block: alignment });
      }
    }
  }

  center(range) {
    this.scrollTo(range.at.reference, "center");
  }

  enter(range) {
    const editable = isEditable(range.at.reference)
      ? range.at.reference
      : range.at.reference.querySelector(editableSelector);

    if (editable) {
      editable.focus();
    }
  }

  leave(_) {
    if (
      this.document.activeElement != this.document.body &&
      this.document.activeElemert != this.document.documentElement
    ) {
      this.document.activeElement.blur();
    }
  }

  // Transitions out of editing an editable. Returns nothing.
  focusOut(target) {
    document.getSelection().removeAllRanges();
    this.setClasses();
    this.setBlockRange(Range.of(Point.of(target.closest(selectableSelector))));
  }

  // Transitions into to editing an editable. Returns nothing.
  focusIn(target) {
    this.clearClasses();
    this.setInlineRange(Range.of(
      Point.of(0, target.firstChild),
      Point.of(target.firstChild.nodeValue.length, target.firstChild),
    ));
  }

  // Sets the block selection from the given Range.
  setBlockRange(range) {
    if (range) {
      if (range.at.container !== range.to.container) {
        throw new Error("selection range must have a common container");
      }
      if (!isSelectable(range.at.reference)) {
        throw new Error("selection range start must be selectable");
      }
      if (range.to.reference !== null && !isSelectable(range.to.reference)) {
        throw new Error("selection range end must be selectable (or null)");
      }

      const first = range.at.reference;
      const next = range.to.reference;

      this.clearClasses();
      this.first = first;
      this.next = next;
      this.setClasses();
      this.scrollTo(this.first);
    }
  }

  // Returns the current block selection as a Range.
  getBlockRange() {
    if (this.first) {
      return Range.of(
        Point.of(this.first, this.first.parentNode),
        Point.of(this.next, this.first.parentNode),
      );
    }

    const fallback = this.allSelectable().at(0);
    if (fallback) {
      return Range.of(Point.of(fallback));
    }
    return undefined;
  }

  // Returns a DOM Range from the given Point.
  createDomRangeFromPoint(point) {
    const range = this.document.createRange();
    range.setStart(point.toContainer(), point.toOffset());
    range.setEnd(point.toContainer(), point.toOffset());
    return range;
  }

  // Returns a DOM Range from the given Range.
  createDomRangeFromRange({ at, to }) {
    const range = this.document.createRange();
    range.setStart(at.toContainer(), at.toOffset());
    range.setEnd(to.toContainer(), to.toOffset());
    return range;
  }

  // Sets the DOM Selection from the given Point.
  setInlinePoint(point) {
    if (point) {
      const selection = this.document.getSelection();
      if (point) {
        selection.removeAllRanges();
        selection.addRange(this.createDomRangeFromPoint(point));
      }
    }
  }

  // Sets the DOM Selection from the given Range.
  setInlineRange(range) {
    if (range) {
      const selection = this.document.getSelection();
      if (range) {
        selection.removeAllRanges();
        selection.addRange(this.createDomRangeFromRange(range));
      }
    }
  }

  // Returns the DOM Selection as a Range.
  getInlineRange() {
    if (this.document.getSelection().rangeCount > 0) {
      const range = this.document.getSelection().getRangeAt(0);
      return Range.of(
        Point.fromContainerOffset(range.startContainer, range.startOffset),
        Point.fromContainerOffset(range.endContainer, range.endOffset),
      );
    } else {
      return undefined;
    }
  }
}
