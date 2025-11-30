// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";
import { nextMatch, previousMatch } from "./document.js";

const selectableSet = new Set(["BODY", "LI", "TD", "TR"]);
const selectableSelector = "body, li, td, tr";
const editableSelector = "[contenteditable]";

// TODO: export an application of this, rather than directly this.
export function isSelectable(element) {
  return selectableSet.has(element.nodeName);
}

function isEditable(element) {
  return element.attributes.getNamedItem("contenteditable");
}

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

function* elementSiblings(firstElement, nextElement) {
  let currentElement = firstElement;
  while (currentElement && currentElement !== nextElement) {
    yield currentElement;
    currentElement = currentElement.nextElementSibling;
  }
}

function siblings(firstElement, nextElement) {
  return Array.from(elementSiblings(firstElement, nextElement));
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
        siblings(this.first, this.next).map((element) => {
          element.classList.add("selected");
        });
      }
    }
  }

  moveNext(range) {
    const first = range.start.reference;
    const next = range.end.reference;

    if (first === next) {
      return state(nextMatch(first, isSelectable));
    } else {
      return state(this.allSelected().at(-1));
    }
  }

  movePrevious(range) {
    const first = range.start.reference;
    const next = range.end.reference;

    if (first === next) {
      return state(previousMatch(first, isSelectable));
    } else {
      return state(this.allSelected().at(0));
    }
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
      return state(jump, jump);
    }
  }

  jumpPrevious(range) {
    const jump = range.start.reference.previousElementSibling;
    if (jump) {
      return state(jump, jump);
    }
  }

  selectNext(range) {
    const first = range.start.reference;
    const next = range.end.reference;

    if (next) {
      if (first === next) {
        return state(first, next.nextElementSibling?.nextElementSibling);
      } else {
        return state(first, next.nextElementSibling);
      }
    }
  }

  selectPrevious(range) {
    const first = range.start.reference;
    const next = range.end.reference;

    if (first.previousElementSibling) {
      if (first === next) {
        return state(first.previousElementSibling, next.nextElementSibling);
      } else {
        return state(first.previousElementSibling, next);
      }
    }
  }

  follow() {
    if (this.first) {
      this.first.scrollIntoView({ block: "nearest" });
    }
  }

  center(range) {
    range.start.reference.scrollIntoView({ block: "center" });
  }

  enter(range) {
    const editable = isEditable(range.start.reference)
      ? range.start.reference
      : range.start.reference.querySelector(editableSelector);

    if (editable) {
      editable.focus();
    }
  }

  leave(_range) {
    if (
      this.document.activeElement != this.document.body &&
      this.document.activeElemert != this.document.documentElement
    ) {
      this.document.activeElement.blur();
    }
  }

  // Transitions to editing an editable.
  focusIn(target) {
    const text = target.firstChild;
    this.clearClasses();
    return { blockMode: false, range: Range.of(Point.of(text, 0)) };
  }

  // Transitions out of editing an editable.
  focusOut(target) {
    const closest = target.closest(selectableSelector);
    this.document.getSelection().removeAllRanges();
    this.setClasses();
    return { blockMode: true, range: Range.of(Point.at(closest)) };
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
    this.follow();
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

// Remove all attributes and trim all text (for debug logging).
// function simplify(node) {
//   if (node.nodeType === 3) {
//     node.nodeValue = node.nodeValue.trim();
//   }
//   if (node.nodeType === 1) {
//     node.getAttributeNames().forEach((attribute) => {
//       node.removeAttribute(attribute)
//     });
//     for (const child of node.childNodes) {
//       simplify(child);
//     }
//   }
//   return node;
// }
