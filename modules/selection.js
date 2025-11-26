// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";
import { nextTraversalElement, previousTraversalElement } from "./document.js";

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

function makeState(first, next) {
  next = (next === undefined) ? first : next;
  return {
    blockMode: true,
    range: Range.from(
      Point.at(first.parentNode, first),
      Point.at(first.parentNode, next),
    ),
  };
}

// first is the first element of the selection.
// next in the next element after the selection.
// first and next are siblings
// first is not null
// next may be null to imply the last sibling is selected.
// if first equals next, the selection is collapsed but still has a position

export class Selection {
  constructor(document) {
    this.document = document;
    this.first = undefined;
    this.next = undefined;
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
      return element.previousElementSibling || element.parentNode;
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
      return element.nextElementSibling || element.parentNode;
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
    this.document.querySelectorAll(".current").forEach((element) => {
      element.classList.remove("current");
    });
  }

  setClasses() {
    if (this.first) {
      if (this.first === this.next) {
        this.first.classList.add("current");
      } else {
        siblings(this.first, this.next).map((element) => {
          element.classList.add("selected");
        });
      }
    }
  }

  follow(first, next) {
    const all = siblings(first, next);
    let view;
    if (next !== this.next) {
      view = all.at(-1) || next;
    }
    if (first !== this.first) {
      view = all.at(0) || first;
    }
    if (view && view.scrollIntoView) {
      view.scrollIntoView({ block: "nearest" });
    }
  }

  moveDown(range) {
    if (range) {
      const first = range.start.reference;
      const next = range.end.reference;
      const last = siblings(first, next).at(-1);

      if (first === next) {
        return makeState(this.nextEditableElement(first));
      } else {
        return makeState(next || this.nextEditableElement(last));
      }
    } else {
      return makeState(this.editable().at(0));
    }
  }

  moveUp(range) {
    if (range) {
      const first = range.start.reference;
      const next = range.end.reference;

      if (first === next) {
        return makeState(this.previousEditableElement(first));
      } else {
        return makeState(siblings(first, next).at(0));
      }
    } else {
      return makeState(this.editable().at(-1));
    }
  }

  selectDown(range) {
    if (range) {
      const first = range.start.reference;
      const next = range.end.reference;

      if (next) {
        if (next.nextElementSibling) {
          return makeState(first, next.nextElementSibling);
        } else {
          return makeState(
            first.parentElement,
            next.parentElement.nextElementSibling,
          );
        }
      }
    }
  }

  selectUp(range) {
    if (range) {
      const first = range.start.reference;
      const next = range.end.reference;
      const prev = this.previousEditableElement(first);

      if (first === next) {
        return makeState(prev, prev.nextElementSibling);
      } else {
        if (first.previousElementSibling) {
          return makeState(first.previousElementSibling, next);
        }
      }
    }
  }

  center(range) {
    const printElement = (element) => {
      if (element) {
        const current = element.cloneNode(true);
        return simplify(current).outerHTML.slice(0, 80);
      } else {
        return element;
      }
    };

    if (range?.start.reference) {
      const prev1 = previousTraversalElement(range.start.reference);
      const curr = range.start.reference;
      const next1 = nextTraversalElement(range.start.reference);

      const prev2 = previousTraversalElement(prev1);
      const next2 = nextTraversalElement(next1);

      console.log("prev2:\n", printElement(prev2));
      console.log("prev1:\n", printElement(prev1));
      console.log("curr:\n", printElement(curr));
      console.log("next1:\n", printElement(next1));
      console.log("next2:\n", printElement(next2));

      range.start.reference.scrollIntoView({ block: "center" });
    }
  }

  enter(range) {
    if (range?.start.reference.attributes.getNamedItem("contenteditable")) {
      range.start.reference.focus();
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

  // Transitions to editing an editable. (Focus event, not keyboard event.)
  focusin(target) {
    const text = target.firstChild;
    this.clearClasses();
    return { blockMode: false, range: Range.at(Point.at(text, 0)) };
  }

  // Transitions out of editing an editable. (Focus event, not keyboard event.)
  focusout(target) {
    this.document.getSelection().removeAllRanges();
    this.setClasses();
    return {
      blockMode: true,
      range: Range.from(
        Point.at(target.parentNode, target),
        Point.at(target.parentNode, target.nextElementSibling),
      ),
    };
  }

  // Sets the block selection from the given Range.
  setBlockRange(range) {
    if (range) {
      if (range.start.container !== range.end.container) {
        throw new TypeError("Selection range must have a common container");
      }

      const first = range.start.reference;
      const next = range.end.reference;

      this.follow(first, next);
      this.clearClasses();
      this.first = first;
      this.next = next;
      this.setClasses();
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

// Remove all attributes and trim all text.
function simplify(node) {
  if (node.nodeType === 3) {
    node.nodeValue = node.nodeValue.trim();
  }
  if (node.nodeType === 1) {
    node.getAttributeNames().forEach((attribute) => {
      node.removeAttribute(attribute)
    });
    for (const child of node.childNodes) {
      simplify(child);
    }
  }
  return node;
}
