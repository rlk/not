// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";
import { nextMatch, previousMatch } from "./document.js";

function isSelectable(element) {
  return ["BODY", "LI"].includes(element.nodeName);
}

function isEditable(element) {
  return element.classList.contains("contenteditable");
}

function state(first, next) {
  if (first) {
    next = (next === undefined) ? first : next;

    console.log("first: ", first);
    console.log("next: ", next);

    if (!isSelectable(first)) {
      throw new Error("first element given is not selectable");
    }
    if (next !== null && !isSelectable(next)) {
      throw new Error("next element given is not selectable (or null)");
    }

    return {
      blockMode: true,
      range: Range.from(
        Point.at(first.parentNode, first),
        Point.at(first.parentNode, next),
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
    this.first = undefined;
    this.next = undefined;
  }

  allSelected() {
    return Array.from(this.document.querySelectorAll(".selected"));
  }

  allSelectable() {
    return Array.from(this.document.querySelectorAll("body, li"));
  }

  allEditable() {
    return Array.from(this.document.querySelectorAll("[contenteditable]"));
  }

  // Return the editable before the given editable, or the editable itself.
  // previousEditableElement(element) {
  //   const all = this.editable();
  //   const index = Array.from(all).indexOf(element);

  //   if (index < 0 && all.length > 0) {
  //     return element.previousElementSibling || element.parentNode;
  //   }
  //   if (index > 0) {
  //     return all[index - 1];
  //   }
  //   return element;
  // }

  // Return the editable after the given editable, or the editable itself.
  // nextEditableElement(element) {
  //   const all = this.editable();
  //   const index = Array.from(all).indexOf(element);

  //   if (index < 0 && all.length > 0) {
  //     return element.nextElementSibling || element.parentNode;
  //   }
  //   if (index < all.length - 1) {
  //     return all[index + 1];
  //   }
  //   return element;
  // }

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

  moveNext(range) {
    if (range) {
      const first = range.start.reference;
      const next = range.end.reference;

      if (first === next) {
        return state(nextMatch(first, isSelectable));
      } else {
        return state(this.allSelected().at(-1));
      }
    } else {
      return state(this.allSelectable().at(0));
    }
  }

  movePrevious(range) {
    if (range) {
      const first = range.start.reference;
      const next = range.end.reference;

      if (first === next) {
        return state(previousMatch(first, isSelectable));
      } else {
        return state(this.allSelected().at(0));
      }
    } else {
      return state(this.allSelectable().at(-1));
    }
  }

  moveOut(range) {
    if (range) {
      const jump = previousMatch(range.start.container, isSelectable);
      if (jump) {
        return state(jump);
      }
    }
  }

  jumpNext(range) {
    if (range) {
      const jump = range.start.reference.nextElementSibling;
      if (jump) {
        return state(jump, jump);
      }
    }
  }

  jumpPrevious(range) {
    if (range) {
      const jump = range.start.reference.previousElementSibling;
      if (jump) {
        return state(jump, jump);
      }
    }
  }

  selectNext(range) {
    if (range) {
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
  }

  selectPrevious(range) {
    if (range) {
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
  }

  follow() {
    if (this.first) {
      this.first.scrollIntoView({ block: "nearest" });
    }
  }

  center(range) {
    if (range?.start.reference) {
      range.start.reference.scrollIntoView({ block: "center" });
    }
  }

  enter(range) {
    // The editable won't be the range start reference. Find it.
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
      // TODO assert that the container and reference have the required tags.
      if (range.start.container !== range.end.container) {
        throw new TypeError("Selection range must have a common container");
      }

      const first = range.start.reference;
      const next = range.end.reference;

      this.clearClasses();
      this.first = first;
      this.next = next;
      this.setClasses();
      this.follow();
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
