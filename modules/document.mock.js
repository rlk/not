// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { DOMParser, DocumentFragment } from "@b-fuze/deno-dom";

// A MockDOMParser uses a real DOMParser but alters the document after parsing.
export class MockDOMParser {
  parseFromString(html, mimeType) {
    const document = new DOMParser().parseFromString(html, mimeType);

    // Add the Range API.
    document.createRange = function () {
      return new MockRange();
    };

    // Add the Selection API.
    document.selection = new MockSelection();
    document.getSelection = function () {
      return document.selection;
    };

    // Add focus and blur to all parsed Elements.
    document.body.querySelectorAll("*").forEach((element) => {
      this.fixElement(document, element);
    });

    // Add focus and blur to any new Elements as well.
    document.createElementWrapped = document.createElement;
    document.createElement = function (tagName) {
      return this.fixElement(
        document,
        document.createElementWrapped.call(document, tagName),
      );
    };
    return document;
  }

  // deno-dom's dispatchEvent only dispatches the event if the EventTarget has
  // a listener for the given event type. This is unexpected, and the event
  // should instead bubble. Adding empty listeners works around this.
  fixElement(document, element) {
    element.addEventListener("focusin", (_) => {});
    element.addEventListener("focusout", (_) => {});

    element.focus = () => {
      element.dispatchEvent(new Event("focusin", { bubbles: true }));
      document.activeElement = element;
    };
    element.blur = () => {
      document.activeElement = element;
      element.dispatchEvent(new Event("focusout", { bubbles: true }));
    };

    return element;
  }
}

// https://developer.mozilla.org/en-US/docs/Web/API/Range
class MockRange {
  #collapsed() {
    return this.startOffset === this.endOffset &&
      this.startContainer === this.endContainer;
  }
  setStart(container, offset) {
    this.startContainer = container;
    this.startOffset = offset;
    this.collapsed = this.#collapsed();
  }
  setEnd(container, offset) {
    this.endContainer = container;
    this.endOffset = offset;
    this.collapsed = this.#collapsed();
  }
  createContextualFragment(html) {
    const fragment = new DocumentFragment();
    const pastable = new DOMParser().parseFromString(html, "text/html");
    Array.from(pastable.body.childNodes).forEach((node) => {
      fragment.appendChild(node);
    });
    return fragment;
  }
  selectNode() {}
}

// https://developer.mozilla.org/en-US/docs/Web/API/Selection
class MockSelection {
  constructor() {
    this.removeAllRanges();
  }
  removeAllRanges() {
    this.ranges = [];
    this.rangeCount = 0;
    this.isCollapsed = true;
  }
  addRange(range) {
    this.ranges.push(range);
    this.rangeCount = this.ranges.length;
    this.isCollapsed = range.collapsed;
  }
  getRangeAt(i) {
    return this.ranges[i];
  }
  modify(_, direction, granularity) {
    const toend = (text, offset) => {
      return Math.max(text.slice(offset).search(/\W/), 0);
    };
    const tostart = (text, offset) => {
      return toend(text.split("").reverse().join(""), text.length - offset);
    };
    const range = this.ranges[0];

    switch (true) {
      case direction === "forward" && granularity === "character":
        range.endOffset += 1;
        break;
      case direction === "backward" && granularity === "character":
        range.startOffset -= 1;
        break;
      case direction === "forward" && granularity === "word":
        range.endOffset += toend(
          range.endContainer.textContent,
          range.endOffset,
        );
        break;
      case direction === "backward" && granularity === "word":
        range.startOffset -= tostart(
          range.endContainer.textContent,
          range.endOffset,
        );
        break;
      case direction === "forward" && granularity === "lineboundary":
        range.endOffset = range.endContainer.textContent.length;
        break;
      case direction === "backward" && granularity === "lineboundary":
        range.startOffset = 0;
        break;
    }
  }
}
