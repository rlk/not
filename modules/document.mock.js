// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { DocumentFragment, DOMParser } from "@b-fuze/deno-dom";

// MockDOMParser is not strictly a mock as it uses a real DOMParser. However,
// it attaches mocks to the resulting document.
export class MockDOMParser {
  constructor(
    focusElement = undefined,
    blurElement = undefined,
    clickElement = undefined,
  ) {
    this.focusElement = focusElement;
    this.blurElement = blurElement;
    this.clickElement = clickElement;
  }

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

    // Add focus and blur to all editable elements.
    const tags = ["H1", "H2", "H3", "H4", "H5", "H6", "P"];
    for (
      const element of Array.from(document.querySelectorAll(tags.join(",")))
    ) {
      element.focus = () => this.focusElement(element);
      element.blur = () => this.blurElement(element);
    }

    for (const element of Array.from(document.querySelectorAll("OUTPUT"))) {
      element.htmlFor = new MockDOMTokenList();
    }

    // Ensure focus, blur, and click are added to any new Elements.
    const createElementOrig = document.createElement;
    document.createElement = (localName) => {
      const element = createElementOrig(localName);
      if (tags.includes(localName)) {
        element.focus = () => this.focusElement(element);
        element.blur = () => this.blurElement(element);
      }
      if (localName === "output") {
        element.htmlFor = new MockDOMTokenList();
      }
      element.click = () => this.clickElement(element);
      return element;
    };

    return document;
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
    const pastable = new MockDOMParser().parseFromString(html, "text/html");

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

// https://developer.mozilla.org/en-US/docs/Web/API/EventTarget
export class MockEventTarget {
  listeners = new Map();
  addEventListener(name, func) {
    this.listeners.set(name, func);
  }
  getEventListener(name) {
    return this.listeners.get(name);
  }
}

// https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList
export class MockDOMTokenList {
  tokens = new Set();
  set value(string) {
    if (string.trim() === "") {
      this.tokens.clear();
    } else {
      this.tokens = new Set(string.trim().split(" "));
    }
  }
  get value() {
    return [...this.tokens].join(" ");
  }
  get length() {
    return this.tokens.size;
  }
  values() {
    return this.tokens.values();
  }
  add(token) {
    this.tokens.add(token);
  }
  remove(token) {
    this.tokens.delete(token);
  }
  contains(token) {
    return this.tokens.has(token);
  }
}

// https://developer.mozilla.org/en-US/docs/Web/API/Element
export class MockElement extends MockEventTarget {
  children = [];
  attributes = new Map();
  classList = new MockDOMTokenList();
  constructor(ownerDocument, tagName) {
    super();
    this.ownerDocument = ownerDocument;
    this.tagName = tagName;
  }
  setAttribute(name, value) {
    this.attributes.set(name, value);
  }
  append(element) {
    this.children.push(element);
  }
  contains(element) {
    return this.children.includes(element);
  }
  querySelector(selector) {
    return this.children.find((e) => e.classList.contains(selector.slice(1)));
  }
}

// https://developer.mozilla.org/en-US/docs/Web/API/Document
export class MockDocument extends MockEventTarget {
  elements = [];
  createElement(tagName) {
    return this.elements[this.elements.length] = new MockElement(this, tagName);
  }
  querySelector(selector) {
    return this.elements.find((e) => e.classList.contains(selector.slice(1)));
  }
}

// https://developer.mozilla.org/en-US/docs/Web/API/Window
export class MockWindow extends MockEventTarget {
}
