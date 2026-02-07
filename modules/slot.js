// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { rootTag } from "./document.js";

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
    return `Descendant of ` +
      `${this.container?.firstChild.textContent || null} before ` +
      `${this.reference?.firstChild.textContent || null}`;
  }

  ol() {
    return this.document.createElement("OL");
  }

  // Assumes that element is NOT in the DOM.
  fill(command, selectable) {
    // Slot before an existing reference in a direct container.
    if (
      this.reference && this.container &&
      this.reference.parentElement.parentElement === this.container
    ) {
      command.insert(this.reference.parentElement, selectable, this.reference);
    }

    // Slot at the end of a container.
    if (this.reference === null) {
      if (
        this.container.children === undefined ||
        this.container.children.length < 2
      ) {
        command.append(this.container, this.ol());
      }
      command.insert(this.container.children[1], selectable, null);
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
