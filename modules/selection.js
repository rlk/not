// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";
import {
  editableSelector,
  isSelectableInMain,
  nextMatch,
  previousMatch,
  rootSelector,
  selectableSelector,
  siblings,
} from "./document.js";

function nearest(range, selector) {
  const element = range.at.toElement();

  if (element.matches(selector)) {
    return element;
  }
  if (element.querySelector(selector)) {
    return element.querySelector(selector);
  }
  if (element.closest(selector)) {
    return element.closest(selector);
  }
  return null;
}

// Returns the non-empty range over the given empty range.
function overBlock(range) {
  return Range.over(range.at.reference);
}

// Returns the empty range at the beginning of the given non-empty range.
function atFirst(range) {
  return Range.of(range.at);
}

// Returns the empty range at the end of the given non-empty range.
function atLast(range) {
  return Range.of(Point.of(Array.from(range.siblings()).at(-1)));
}

// Returns the empty range at the containing selectable block.
function atContainingSelectable(range) {
  const target = previousMatch(range.at.container, isSelectableInMain);
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the empty range at the previous (traversal order) selectable block.
function atPreviousSelectable(range) {
  const target = previousMatch(range.at.reference, isSelectableInMain);
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the empty range at the next (traversal order) selectable block.
function atNextSelectable(range) {
  const target = nextMatch(range.at.reference, isSelectableInMain);
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the empty range at the previous sibling.
function atPreviousSibling(range) {
  const target = range.at.reference.previousElementSibling;
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the empty range at the next sibling.
function atNextSibling(range) {
  const target = range.at.reference.nextElementSibling;
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the empty range at the last sibling.
function atLastSibling(range) {
  const target = range.at.container.lastElementChild;
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the empty range at the last child.
function atLastChild(range) {
  const target = range.at.reference.lastElementChild?.lastElementChild;
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the empty range at the previous cousin.
function atPreviousCousin(range) {
  const target = range.at.container.parentElement?.previousElementSibling
    ?.children?.item(1)
    ?.children?.item(range.at.toChildrenIndex());
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the empty range at the next cousin.
function atNextCousin(range) {
  const target = range.at.container.parentElement?.nextElementSibling
    ?.children?.item(1)
    ?.children?.item(range.at.toChildrenIndex());
  return target ? Range.of(Point.of(target)) : undefined;
}

// Returns the range including the previous sibling.
function withPreviousSibling(range) {
  const a = range.at.reference.previousElementSibling ?? range.at.reference;
  const b = range.to.reference;
  return Range.of(
    Point.of(a, range.at.container),
    Point.of(b, range.at.container),
  );
}

// Returns the range including the next sibling.
function withNextSibling(range) {
  const a = range.at.reference;
  const b = range.to.reference?.nextElementSibling ?? null;
  return Range.of(
    Point.of(a, range.at.container),
    Point.of(b, range.at.container),
  );
}

export class Selection {
  constructor(document) {
    this.document = document;
    this.first = this.document.querySelector(rootSelector);
    this.next = this.document.querySelector(rootSelector);
    this.#setClasses();
  }

  refresh() {
    this.#clearClasses();
    this.first = this.document.querySelector(rootSelector);
    this.next = this.document.querySelector(rootSelector);
    this.#setClasses();
  }

  #clearClasses() {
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

  #setClasses() {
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

  activate() {
    this.#setClasses();
  }

  deactivate() {
    this.#clearClasses();
  }

  // Transitions in to editing an editable.
  enterEditable(range) {
    const editable = nearest(range, editableSelector);

    if (editable && !editable.hasAttribute("contenteditable")) {
      editable.setAttribute("contenteditable", "plaintext-only");
      this.#clearClasses();

      if (editable.childNodes?.length > 0) {
        if (range.isInText()) {
          this.setInlineRange(range);
        } else {
          this.setInlineRange(Range.of(
            Point.atLeaf(editable.firstChild, editable),
            Point.atLeaf(null, editable),
          ));
        }
      } else {
        const text = this.document.createTextNode("");
        editable.appendChild(text);
        this.setInlineRange(Range.of(Point.of(0, text)));
      }
    }
    return editable;
  }

  // Transitions out of editing an editable.
  leaveEditable(range, select) {
    const editable = nearest(range, editableSelector);

    if (editable) {
      editable.removeAttribute("contenteditable");
      this.#setClasses();
      this.selectBlock(editable, select);
    }
    return editable;
  }

  // Move the block selection directly to `target` regardless of state.
  selectBlock(target, select) {
    if (isSelectableInMain(target.closest(selectableSelector))) {
      this.#setClasses();

      const selectable = target.closest(selectableSelector);
      if (select) {
        this.setBlockRange(Range.over(selectable));
      } else {
        this.setBlockRange(Range.of(Point.of(selectable)));
      }

      this.document.getSelection().removeAllRanges();
    }
  }

  scrollTo(target, alignment = "nearest") {
    if (target) {
      if (target.children.length > 0) {
        target = target.children[0];
      }
      if (target.scrollIntoView) {
        target.scrollIntoView({ block: alignment });
      }
    }
  }

  center(range) {
    this.scrollTo(range.at.reference, "center");
  }

  // Sets the block selection from the given Range.
  setBlockRange(range) {
    if (range) {
      if (range.at.container !== range.to.container) {
        throw new Error("selection range must have a common container");
      }
      if (!isSelectableInMain(range.at.reference)) {
        throw new Error("selection range start must be selectable");
      }
      if (
        range.to.reference !== null && !isSelectableInMain(range.to.reference)
      ) {
        throw new Error("selection range end must be selectable (or null)");
      }

      const first = range.at.reference;
      const next = range.to.reference;

      this.#clearClasses();
      this.first = first;
      this.next = next;
      this.#setClasses();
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
  }

  // Returns a DOM Range from the given Point.
  #createDomRangeFromPoint(point) {
    const range = this.document.createRange();
    range.setStart(point.toContainer(), point.toOffset());
    range.setEnd(point.toContainer(), point.toOffset());
    return range;
  }

  // Returns a DOM Range from the given Range.
  #createDomRangeFromRange({ at, to }) {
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
        selection.addRange(this.#createDomRangeFromPoint(point));
      }
    }
  }

  // Sets the DOM Selection from the given Range.
  setInlineRange(range) {
    if (range) {
      const selection = this.document.getSelection();
      selection.removeAllRanges();
      selection.addRange(this.#createDomRangeFromRange(range));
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
    }
    return undefined;
  }

  // Returns the Element containing the current DOM Selection.
  // getInlineElement() {
  //   if (this.document.getSelection().rangeCount > 0) {
  //     const range = this.document.getSelection().getRangeAt(0);
  //     const node = range.commonAncestorContainer;
  //     if (node) {
  //       return (node === 1) ? node : node.parentElement;
  //     }
  //   }
  //   return null;
  // }

  // Sets the offsets of the current DOM Range (for testing).
  setInlineOffsets(startOffset, endOffset) {
    const selection = this.document.getSelection();
    const range = selection.getRangeAt(0);

    range.setStart(range.startContainer, startOffset);
    range.setEnd(range.endContainer, endOffset);

    selection.removeAllRanges();
    selection.addRange(range);
  }

  moveUp(range, option) {
    return range.isEmpty()
      ? (option
        ? atPreviousCousin(range) ?? atPreviousSibling(range)
        : atPreviousSelectable(range)) ??
        range
      : atFirst(range);
  }

  moveDown(range, option) {
    return range.isEmpty()
      ? (option
        ? atNextCousin(range) ?? atNextSibling(range)
        : atNextSelectable(range)) ??
        range
      : atLast(range);
  }

  moveLeft(range, option) {
    return range.isEmpty()
      ? (option ? atPreviousSibling(range) : atPreviousSelectable(range)) ??
        range
      : atFirst(range);
  }

  moveRight(range, option) {
    return range.isEmpty()
      ? (option ? atNextSibling(range) : atNextSelectable(range)) ??
        range
      : atLast(range);
  }

  moveHome(range, _option) {
    return atContainingSelectable(range) ?? range;
  }

  moveEnd(range, _option) {
    return atLastChild(range) ?? atLastSibling(range) ?? range;
  }

  selectUp(range, _option) {
    return range.isEmpty() ? overBlock(range) : withPreviousSibling(range);
  }

  selectDown(range, _option) {
    return range.isEmpty() ? overBlock(range) : withNextSibling(range);
  }

  selectLeft(range, _option) {
    return range.isEmpty() ? overBlock(range) : withPreviousSibling(range);
  }

  selectRight(range, _option) {
    return range.isEmpty() ? overBlock(range) : withNextSibling(range);
  }
}
