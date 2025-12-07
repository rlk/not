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

// TODO: move this to a separate module.
function state(first, next) {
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

    return {
      blockMode: true,
      range: Range.from(
        Point.of(first.parentNode, first),
        Point.of(first.parentNode, next),
      ),
    };
  }
}

export function* elementSiblings(firstElement, nextElement) {
  let currentElement = firstElement;
  while (currentElement && currentElement !== nextElement) {
    yield currentElement;
    currentElement = currentElement.nextElementSibling;
  }
}

export class Selection {
  constructor(document) {
    this.document = document;
    this.first = document.body;
    this.next = document.body;
    this.ranges = new Map();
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
        elementSiblings(this.first, this.next).forEach((element) => {
          element.classList.add("selected");
        });
      }
    }
  }

  moveNext(range) {
    if (range.isEmpty()) {
      return state(nextMatch(range.start.reference, isSelectable));
    } else {
      return state(this.allSelected().at(-1));
    }
  }

  movePrevious(range) {
    return state(previousMatch(range.start.reference, isSelectable));
  }

  moveOut(range) {
    const jump = previousMatch(range.start.container, isSelectable);
    if (jump) {
      return state(jump);
    }
  }

  jumpNext(range) {
    const jump = range.start.reference.nextElementSibling;
    if (jump) {
      return state(jump);
    }
  }

  jumpPrevious(range) {
    const jump = range.start.reference.previousElementSibling;
    if (jump) {
      return state(jump);
    }
  }

  selectNext(range) {
    const first = range.start.reference;
    const next = range.end.reference;

    if (next) {
      if (range.isEmpty()) {
        const selectable = nextMatch(first, isSelectable);
        return state(
          selectable,
          selectable.nextElementSibling,
        );
      } else {
        return state(first, next.nextElementSibling);
      }
    }
  }

  selectPrevious(range) {
    const first = range.start.reference;
    const next = range.end.reference;

    if (range.isEmpty()) {
      return state(first, first.nextElementSibling);
    } else {
      return state(first.previousElementSibling, next);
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
    this.scrollTo(range.start.reference, "center");
  }

  enter(range) {
    const editable = isEditable(range.start.reference)
      ? range.start.reference
      : range.start.reference.querySelector(editableSelector);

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

  // Stores the current selection and transitions out of editing an editable.
  focusOut(target) {
    const key = target.innerHTML;
    const selection = document.getSelection();

    if (selection.rangeCount > 0) {
      this.ranges.set(key, Range.fromDomRange(selection.getRangeAt(0)));
      selection.removeAllRanges();
    }

    this.setClasses();
    const closest = target.closest(selectableSelector);
    return { blockMode: true, range: Range.of(Point.at(closest)) };
  }

  // Restores any stored selection and transitions into to editing an editable.
  focusIn(target) {
    const key = target.innerHTML;
    const range = document.createRange();
    const selection = document.getSelection();

    if (this.ranges.has(key)) {
      this.ranges.get(key).toDomRange(range);
    } else {
      range.selectNodeContents(target.firstChild);
    }

    selection.removeAllRanges();
    selection.addRange(range);
    this.clearClasses();
  }

  // Sets the block selection from the given Range.
  setBlockRange(range) {
    if (range.start.container !== range.end.container) {
      throw new Error("selection range must have a common container");
    }
    if (!isSelectable(range.start.reference)) {
      throw new Error("selection range start must be selectable");
    }
    if (range.end.reference !== null && !isSelectable(range.end.reference)) {
      throw new Error("selection range end must be selectable (or null)");
    }

    const first = range.start.reference;
    const next = range.end.reference;

    this.clearClasses();
    this.first = first;
    this.next = next;
    this.setClasses();
    this.scrollTo(this.first);
  }

  // Returns the current block selection as a Range.
  getBlockRange() {
    if (this.first) {
      return Range.from(
        Point.of(this.first.parentNode, this.first),
        Point.of(this.first.parentNode, this.next),
      );
    }

    const fallback = this.allSelectable().at(0);
    if (fallback) {
      return Range.of(Point.at(fallback));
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
}
