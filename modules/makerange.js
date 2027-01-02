// Copyright 2027 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { NodeRange } from "./noderange.js";
import { TextRange } from "./textrange.js";

// A fluent Builder interface for NodeRange and TextRange.
export class MakeRange {
  static Builder = class {
    // Returns a NodeRange at the given node selector.
    at(selector) {
      this.func = function (document) {
        const element = document.querySelector(selector);
        if (element === null) {
          throw new Error(`at ${selector} not found`);
        }
        return new NodeRange(
          element.parentElement,
          element,
          element.parentElement,
          element,
        );
      };
      return this;
    }

    // Extends a NodeRange to the given node selector.
    to(selector) {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        const element = document.querySelector(selector);
        return new NodeRange(
          range.atNode,
          range.atNext,
          element.parentElement,
          element,
        );
      };
      return this;
    }

    // Moves the `at` of a NodeRange to the next sibling.
    atNext() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.atNext === null) {
          throw new Error(`atNext with no sibling`);
        }
        return new NodeRange(
          range.atNode,
          range.atNext.nextSibling,
          range.atNode,
          range.atNext.nextSibling,
        );
      };
      return this;
    }

    // Moves the `to` of the NodeRange to the next sibling.
    toNext() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        if (range.toNext === null) {
          throw new Error(`toNext with no sibling`);
        }
        return new NodeRange(
          range.atNode,
          range.atNext,
          range.toNode,
          range.toNext.nextSibling,
        );
      };
      return this;
    }

    // Moves the `at` of the NodeRange to the end of the sibling list.
    atEnd() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        return new NodeRange(
          range.atNode,
          null,
          range.atNode,
          null,
        );
      };
      return this;
    }

    // Moves the `to` of the NodeRange to the end of the sibling list.
    toEnd() {
      const func = this.func;
      this.func = function (document) {
        const range = func(document);
        return new NodeRange(
          range.atNode,
          range.atNext,
          range.toNode,
          null,
        );
      };
      return this;
    }

    // Sets the `at` text node index and offset.
    atText(atOffset = 0, atIndex = 0) {
      this.atOffset = atOffset;
      this.atIndex = atIndex;
      return this;
    }

    // Sets the `to` text node index and offset.
    toText(toOffset = 0, toIndex = 0) {
      this.atOffset = this.atOffset ?? 0;
      this.atIndex = this.atIndex ?? 0;
      this.toOffset = toOffset;
      this.toIndex = toIndex;
      return this;
    }

    // Returns a NodeRange or TextRange, using any text indices and offsets.
    in(document) {
      const range = this.func(document);
      if (this.atOffset === undefined) {
        return range;
      } else {
        const atOffset = this.atOffset;
        const toOffset = this.toOffset ?? atOffset;
        const atIndex = this.atIndex ?? 0;
        const toIndex = this.toIndex ?? atIndex;
        const atText = range.atNext?.childNodes[atIndex];
        const toText = range.toNext?.childNodes[toIndex];
        if (atText?.nodeType !== 3) {
          throw new Error(`child ${atIndex} is not a Text Node`);
        }
        if (toText?.nodeType !== 3) {
          throw new Error(`child ${toIndex} is not a Text Node`);
        }
        return new TextRange(
          atText,
          atOffset,
          toText,
          toOffset,
        );
      }
    }
  };

  static at(where) {
    return (new MakeRange.Builder()).at(where);
  }
}
