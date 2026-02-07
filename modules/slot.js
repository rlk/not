// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { rootTag } from "./document.js";

// Parent and sibling are both selectable.
// Sibling may be null.
// Sibling is a descendant of parent, but not necessarily immediate.
export class Slot {
  constructor(parent, sibling) {
    this.parent = parent;
    this.sibling = sibling;
  }

  toString() {
    return `Child of ` +
      `${this.parent?.firstChild.textContent || null} before ` +
      `${this.sibling?.firstChild.textContent || null}`;
  }
}

export function* allSlotsOfSelectable(parent, element) {

  if (element.children.length > 1) {
    yield new Slot(element, element.children[1].children[0]);

    for (const child of element.children[1].children) {
      if (parent) {
        yield new Slot(parent, child);
      }

      yield* allSlotsOfSelectable(element, child);
      yield new Slot(element, child.nextElementSibling);
    }
  } else {
    yield new Slot(element, null);
  }
}

export function* allSlots(document) {
  const root = document.querySelector(rootTag);
  if (root) {
    yield* allSlotsOfSelectable(null, root);
  }
}
