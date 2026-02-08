// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { rootTag, siblings } from "./document.js";

// container and reference are both selectable.
// reference may be null to indicate the last child.
// reference is a descendant of container, but not necessarily immediate.
export class Slot {
  constructor(document, container, reference) {
    this.document = document;
    this.container = container;
    this.reference = reference;
  }

  toString() {
    let type = "!";

    if (this.reference === null) {
      type = "+";
    } else if (this.reference.parentElement.parentElement === this.container) {
      type = "<";
    }

    return `Descendant ${type} of ` +
      `${this.container?.firstChild.textContent || null} before ` +
      `${this.reference?.firstChild.textContent || null}`;
  }

  ol() {
    return this.document.createElement("OL");
  }

  // Assumes that element is NOT in the DOM.
  fill(command, selectable) {
    if (this.reference === null) {
      if (this.container.children?.length < 2) {
        command.append(this.container, this.ol());
      }
      command.insert(this.container.children[1], selectable, null);
    } else if (this.reference.parentElement.parentElement === this.container) {
      command.insert(this.container.children[1], selectable, this.reference);
    } else {
      const sibling = this.reference.parentNode.parentNode.nextElementSibling;

      command.insert(this.container.children[1], selectable, sibling);

      if (selectable.children?.length < 2) {
        command.append(selectable, this.ol());
      }

      const dst = selectable.children[1];
      const src = this.reference.parentElement;
      const items = Array.from(siblings(this.reference, null));

      items.forEach((item) => {
        command.remove(src, item);
        command.append(dst, item);
      });

      if (src.children.length == 0) {
        command.remove(src.parentElement, src);
      }
    }
  }
}

export function* allSlotsOfSelectable(document, container, element) {
  if (element.children.length > 1) {
    yield new Slot(document, element, element.children[1].children[0]);

    for (const child of element.children[1].children) {
      if (container) {
        yield new Slot(document, container, child);
      }

      yield* allSlotsOfSelectable(document, element, child);
      yield new Slot(document, element, child.nextElementSibling);
    }
  } else {
    yield new Slot(document, element, null);
  }
}

export function* allSlots(document) {
  const root = document.querySelector(rootTag);
  if (root) {
    yield* allSlotsOfSelectable(document, null, root);
  }
}
