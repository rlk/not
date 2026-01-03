// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { DOMParser } from "@b-fuze/deno-dom";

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
        document, document.createElementWrapped.call(document, tagName),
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
      element.dispatchEvent(new Event("focusout", { bubbles: true }));
      document.activeElement = document.body;
    };

    return element;
  }
}

// https://developer.mozilla.org/en-US/docs/Web/API/Range
class MockRange {
  setStart(container, offset) {
    this.startContainer = container;
    this.startOffset = offset;
  }
  setEnd(container, offset) {
    this.endContainer = container;
    this.endOffset = offset;
  }
}

// https://developer.mozilla.org/en-US/docs/Web/API/Selection
class MockSelection {
  constructor() {
    this.removeAllRanges();
  }
  removeAllRanges() {
    this.ranges = [];
    this.rangeCount = 0;
  }
  addRange(range) {
    this.ranges.push(range);
    this.rangeCount = this.ranges.length;
  }
  getRangeAt(i) {
    return this.ranges[i];
  }
}
