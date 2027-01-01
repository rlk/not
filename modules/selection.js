// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Point } from "./point.js";
import { Range } from "./range.js";
import { NodeRange } from "./noderange.js";
import { TextRange } from "./textrange.js";
import {
  editableSelector,
  isSelectable,
  isSelectableInMain,
  nextMatch,
  previousMatch,
  rootSelector,
  selectableSelector,
  siblings,
  tableSelector,
} from "./document.js";

// Returns the given element only if selectable.
function selectableOrUndefined(element) {
  return (element && isSelectable(element)) ? element : undefined;
}

// Returns the range at the beginning of the given non-empty range.
function atFirst(range) {
  return Range.of(range.at);
}

// Returns the range at the end of the given non-empty range.
function atLast(range) {
  return Range.at(Array.from(range.siblings()).at(-1));
}

// Returns the range at the closest selected block.
function atClosest(range, selector) {
  return Range.mapAt(range).reference((e) => e.closest(selector) ?? undefined);
}

// Returns the range at the closest selectable block.
function atClosestSelectable(range) {
  return Range.mapAt(range).container((e) => e.closest(selectableSelector));
}

// Returns the range at the selectable of the closest table block.
function atClosestTable(range) {
  return Range.mapAt(range).container(
    (e) => e.closest(tableSelector).parentElement,
  );
}

// Returns the range at the previous (traversal order) selectable block.
function atPreviousSelectable(range) {
  return Range.mapAt(range).reference((e) =>
    previousMatch(e, isSelectableInMain)
  );
}

// Returns the range at the next (traversal order) selectable block.
function atNextSelectable(range) {
  return Range.mapAt(range).reference((e) => nextMatch(e, isSelectableInMain));
}

// Returns the range at the previous sibling.
function atPreviousSibling(range) {
  return Range.mapAt(range).reference((e) => e.previousElementSibling);
}

// Returns the range at the next sibling.
function atNextSibling(range) {
  return Range.mapAt(range).reference((e) => e.nextElementSibling);
}

// Returns the range at the first sibling.
function atFirstSibling(range) {
  return Range.mapAt(range).container((e) => e.firstElementChild);
}

// Returns the range at the last sibling.
function atLastSibling(range) {
  return Range.mapAt(range).container((e) => e.lastElementChild);
}

// Returns the range at the first child.
function atFirstChild(range) {
  return Range.mapAt(range).reference((e) =>
    selectableOrUndefined(e.lastElementChild?.firstElementChild)
  );
}

// Returns the range at the last child.
function atLastChild(range) {
  return Range.mapAt(range).reference((e) =>
    selectableOrUndefined(e.lastElementChild?.lastElementChild)
  );
}

// Returns the range at the previous cousin.
function atPreviousCousin(range) {
  return Range.mapAt(range).container((e) =>
    e.parentElement?.previousElementSibling
      ?.children?.item(1)
      ?.children?.item(range.at.toChildrenIndex())
  );
}

// Returns the range at the next cousin.
function atNextCousin(range) {
  return Range.mapAt(range).container((e) =>
    e.parentElement?.nextElementSibling
      ?.children?.item(1)
      ?.children?.item(range.at.toChildrenIndex())
  );
}

// Returns the range at the previous cousin maximally-removed.
function atPreviousCousinRemoved(range) {
  return atBottom(atPreviousCousin(range));
}

// Returns the range at the root.
function atTop(range) {
  return Range.mapAt(range).container((e) => e.closest(rootSelector));
}

// Returns the range at the last child.
function atBottom(range) {
  return atLastChild(range) ? atBottom(atLastChild(range)) : range;
}

// Returns the range at the very beginning of the editable (outside any style).
function atBeginning(range) {
  const editable = range.at.toElement().closest(editableSelector);
  return Range.of(Point.of(editable.firstChild, editable));
}

// Returns the range at the very end of the editable (outside any style).
function atEnd(range) {
  const editable = range.at.toElement().closest(editableSelector);
  return Range.of(Point.of(null, editable));
}

// Returns the next selectable, careful when crossing table boundaries.
function atTableAwareNextSelectable(range) {
  const maybe = atNextSelectable(range);

  const rangeCell = atClosest(range, "ol.table > li > ol > li");
  const maybeCell = atClosest(maybe, "ol.table > li > ol > li");

  if (rangeCell === undefined || maybeCell && rangeCell.isEqualTo(maybeCell)) {
    return maybe;
  }
  return atNextCousin(rangeCell);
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

// Returns the range including all previous siblings up to the first.
function withFirstSibling(range) {
  const result = withPreviousSibling(range);
  return result.isEqualTo(range) ? range : withFirstSibling(result);
}

// Returns the range including all next siblings up to the last.
function withLastSibling(range) {
  const result = withNextSibling(range);
  return result.isEqualTo(range) ? range : withLastSibling(result);
}

// Returns true of the range is at a table head.
function isTableHead(range) {
  return range.at.container
    .classList.contains("table");
}

// Returns true of the range is at a table data.
function isTableData(range) {
  return range.at.container.parentElement.parentElement
    .classList.contains("table");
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
  enterEditable(editable) {
    this.#clearClasses();

    if (editable.hasChildNodes()) {
      this.setInlineRange(Range.of(
        Point.atLeaf(editable.firstChild, editable),
        Point.atLeaf(null, editable),
      ));
    } else {
      const text = this.document.createTextNode("");
      editable.appendChild(text);
      this.setInlineRange(Range.of(Point.of(0, text)));
    }
    return editable;
  }

  // Transitions out of editing an editable.
  leaveEditable(editable) {
    if (editable) {
      this.selectBlock(editable);
    }
    return editable;
  }

  // Move the block selection directly to `target`.
  selectBlock(target, over = false) {
    if (isSelectableInMain(target.closest(selectableSelector))) {
      this.#setClasses();

      const selectable = target.closest(selectableSelector);
      if (over) {
        this.setBlockRange(Range.over(selectable));
      } else {
        this.setBlockRange(Range.at(selectable));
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

  // Sets the node selection from the given NodeRange.
  setNodeRange(range) {
    if (range.atNode !== range.toNode) {
      throw new Error("selection range must have a common container");
    }

    this.#clearClasses();
    this.first = range.atNext;
    this.next = range.toNext;
    this.#setClasses();

    this.scrollTo(this.first);
  }

  // Returns the current node selection as a NodeRange.
  getNodeRange() {
    return new NodeRange(
      this.first.parentNode,
      this.first,
      this.first.parentNode,
      this.next,
    );
  }

  // Sets the text selection from the given TextRange.
  setTextRange(range) {
    range.toSelection(this.document);
  }

  // Returns the current selection as a TextRange.
  getTextRange() {
    return TextRange.fromSelection(this.document);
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

  // Sets the offsets of the current DOM Range (for testing).
  setInlineOffsets(startOffset, endOffset) {
    const selection = this.document.getSelection();
    const range = selection.getRangeAt(0);

    range.setStart(range.startContainer, startOffset);
    range.setEnd(range.endContainer, endOffset);

    selection.removeAllRanges();
    selection.addRange(range);
  }

  moveUp(range) {
    if (range.isEmpty()) {
      if (isTableData(range)) {
        return atPreviousCousinRemoved(range) ?? atPreviousCousin(range) ??
          atClosestTable(range);
      }
      if (isTableHead(range)) {
        return atPreviousSibling(range) ?? atClosestTable(range);
      }
      return atPreviousSelectable(range) ?? range;
    }
    return atFirst(range);
  }

  moveDown(range) {
    if (range.isEmpty()) {
      if (isTableData(range)) {
        return atFirstChild(range) ?? atNextCousin(range) ??
          atNextSibling(atClosestTable(range)) ?? range;
      }
      if (isTableHead(range)) {
        return atNextSibling(range) ??
          atNextSibling(atClosestTable(range)) ?? range;
      }
      return atTableAwareNextSelectable(range) ?? range;
    }
    return atLast(range);
  }

  moveLeft(range) {
    if (range.isEmpty()) {
      if (isTableData(range)) {
        return atPreviousSibling(range) ?? atClosestSelectable(range);
      }
      if (isTableHead(range)) {
        return range;
      }
      return atClosestSelectable(range) ?? range;
    }
    return atFirst(range);
  }

  moveRight(range) {
    if (range.isEmpty()) {
      if (isTableData(range)) {
        return atNextSibling(range) ?? range;
      }
      if (isTableHead(range)) {
        return atFirstChild(range) ?? range;
      }
      return atLastChild(range) ?? range;
    }
    return atLast(range);
  }

  movePrevious(range) {
    if (range.isEmpty()) {
      if (isTableData(range)) {
        return atPreviousCousin(range) ?? range;
      }
      if (isTableHead(range)) {
        return atPreviousSibling(range) ?? range;
      }
      return atPreviousSibling(range) ?? range;
    }
    return atFirst(range);
  }

  moveNext(range) {
    if (range.isEmpty()) {
      if (isTableData(range)) {
        return atNextCousin(range) ?? range;
      }
      if (isTableHead(range)) {
        return atNextSibling(range) ?? range;
      }
      return atNextSibling(range) ?? range;
    }
    return atLast(range);
  }

  moveFirst(range) {
    if (range.isEmpty()) {
      return atFirstSibling(range);
    }
    return atFirst(range);
  }

  moveLast(range) {
    if (range.isEmpty()) {
      return atLastSibling(range);
    }
    return atLast(range);
  }

  moveTop(range) {
    return atTop(range);
  }

  moveBottom(range) {
    return atBottom(range);
  }

  moveBeginning(range) {
    return atBeginning(range);
  }

  moveEnd(range) {
    return atEnd(range);
  }

  extendPrevious(range) {
    if (range.isEmpty()) {
      return range.expand();
    }
    return withPreviousSibling(range);
  }

  extendNext(range) {
    if (range.isEmpty()) {
      return range.expand();
    }
    return withNextSibling(range);
  }

  extendFirst(range) {
    return withFirstSibling(range.expand());
  }

  extendLast(range) {
    return withLastSibling(range.expand());
  }
}
