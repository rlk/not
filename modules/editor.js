// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Alert } from "./alert.js";
import { capture, release, rename, replace } from "./change.js";
import { Command } from "./command.js";
import { Point } from "./point.js";
import { Range } from "./range.js";
import {
  findNamedAncestor,
  headingSelector,
  isList,
  isSelectable,
  normalizeNodes,
  previousMatch,
  selectableSelector,
} from "./document.js";

export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
    this.alert = new Alert();
  }

  // Pushes the `next` command onto the undo stack.
  #push(next) {
    if (this.undoStack.length > 0) {
      const last = this.undoStack.pop();
      if (last.mergesWith(next)) {
        this.undoStack.push(last.mergedWith(next));
      } else {
        this.undoStack.push(last);
        this.undoStack.push(next);
      }
    } else {
      this.undoStack.push(next);
    }
    this.redoStack = [];
  }

  #createTextNode(text = "") {
    return this.document.createTextNode(text);
  }

  #createElement(localName, ...children) {
    const element = this.document.createElement(localName);
    element.append(...children);
    return element;
  }

  #createEditableElement(localName, ...children) {
    const element = this.#createElement(localName, ...children);
    element.setAttribute("contenteditable", "plaintext-only");
    return element;
  }

  #createP(...children) {
    return this.#createEditableElement("P", ...children);
  }

  #createLI(...children) {
    return this.#createElement("LI", ...children);
  }

  #createUL(...children) {
    return this.#createElement("UL", ...children);
  }

  #replace(command, range, ...nodes) {
    return replace(this.document, command, range, ...nodes);
  }

  // Inserts `element` after `range` and returns the range at `target`.
  #doInsertBlock(command, range, element, target) {
    replace(this.document, command, range, element);
    return Range.over(target);
  }

  // Replaces `range` with `elements` and returns the range at `elements`.
  #doReplaceBlock(command, range, elements) {
    replace(this.document, command, range, ...elements);
    this.#renameAllHeadings(command);
    return Range.of(Point.of(elements[0]), range.to);
  }

  // Deletes `range` and returns the range at `element`.
  #doDeleteBlock(command, range, _element, target) {
    replace(this.document, command, range);
    return Range.of(Point.of(target));
  }

  // Context-aware function to add a new LI as a child at `range`.
  #createChildLI(range) {
    if (
      range.at.reference.nodeName === "ARTICLE" ||
      range.at.reference.nodeName === "LI"
    ) {
      const element = this.#createLI(this.#createP(this.#createTextNode("")));
      if (range.at.reference.childElementCount === 1) {
        return {
          range: Range.of(Point.of(null, range.at.reference)),
          element: this.#createUL(element),
          target: element,
        };
      } else {
        return {
          range: Range.of(Point.of(
            range.at.reference.children[1].firstElementChild,
            range.at.reference.children[1],
          )),
          element: element,
          target: element,
        };
      }
    }
  }

  // Context-aware function to add a new LI as a sibling at `range`.
  #createSiblingLI(range) {
    if (range.at.reference.nodeName === "LI") {
      const element = this.#createLI(this.#createP(this.#createTextNode("")));
      if (range.isEmpty()) {
        return {
          range: Range.of(Point.of(
            range.at.reference.nextElementSibling,
            range.at.container,
          )),
          element: element,
          target: element,
        };
      } else {
        return {
          range: range,
          element: element,
          target: element,
        };
      }
    }
    return {};
  }

  // Context-aware function to delete all blocks in `range`.
  #deleteBlockAll(range) {
    if (range.isEmpty()) {
      return this.#deleteBlockAll(Range.over(range.at.reference));
    }
    if (range.isAllSiblings(range)) {
      return this.#deleteBlockAll(Range.over(range.at.container));
    }
    return {
      range: range,
      element: null,
      target: previousMatch(range.at.reference, isSelectable),
    };
  }

  // Context-aware function to paste clipboard `data` over `range`.
  #pasteBlockAll(range, data) {
    if (range.at.reference.nodeName === "LI") {
      const start = this.document.createRange();
      start.selectNode(range.at.container);

      const fragment = start.createContextualFragment(
        data.getData("text/html"),
      );
      const elements = normalizeNodes(fragment.children);

      if (range.isEmpty()) {
        return {
          range: Range.of(Point.of(
            range.at.reference.nextElementSibling,
            range.at.container,
          )),
          elements: elements,
        };
      } else {
        return {
          range: range,
          elements: elements,
        };
      }
    }
    return {};
  }

  // Renaming function for a single heading element.
  #renameHeading(command, element) {
    let depth = 1;
    for (let parent = element; parent; parent = parent.parentNode) {
      if (isList(parent)) {
        depth = depth + 1;
      }
    }
    const name = `H${Math.min(depth, 6)}`;
    if (element.nodeName !== name) {
      rename(this.document, command, element, name);
    }
  }

  // Renaming function for all heading elements.
  #renameAllHeadings(command) {
    this.document.querySelectorAll(headingSelector).forEach((element) =>
      this.#renameHeading(command, element)
    );
  }

  // Renaming function for a list of elements.
  #renameElements(range, name, elements) {
    if (elements.length > 0) {
      const first = range.at.reference;
      const next = range.to.reference;
      const command = Command.createBlock(
        range,
        (command) => {
          elements.forEach((element) => {
            rename(this.document, command, element, name);
          });
          this.#renameAllHeadings(command);

          return Range.of(
            Point.of(first, first.parentNode),
            Point.of(next, first.parentNode),
          );
        },
      );
      this.#push(command);
      return command.getPostRange();
    }
  }

  // Renaming function for content elements.
  #renameContained(range, name) {
    const elements = range.isEmpty()
      ? [range.at.reference]
      : Array.from(range.siblings());
    return this.#renameElements(
      range,
      name,
      elements
        .filter((element) => isSelectable(element))
        .filter((element) =>
          element.childElementCount > 0 &&
          element.firstChild.nodeName !== name
        )
        .map((element) => element.firstChild),
    );
  }

  // Renaming function for list elements.
  #renameContainer(range, name) {
    const elements = [range.at.container];
    return this.#renameElements(
      range,
      name,
      elements.filter((element) => isList(element)),
    );
  }

  // Bindable function to insert `text` over a `range` in inline mode.
  insert(range, text) {
    const node = this.#createTextNode(text);
    const command = Command.createInline(
      range,
      (command) => replace(this.document, command, range, node),
    );
    this.#push(command);
    return command.getPostRange();
  }

  // Bindable function to delete a `range` of text in inline mode.
  delete(range) {
    const command = Command.createInline(
      range,
      (command) => replace(this.document, command, range),
    );
    this.#push(command);
    return command.getPostRange();
  }

  // Bindable function to capture a `range` of text with a new `name` element.
  capture(range, name) {
    const command = Command.createInline(
      range,
      (command) => capture(this.document, command, range, name),
    );
    this.#push(command);
    return command.getPostRange();
  }

  // Bindable function to releases a `range` of text from any `name` element.
  release(range, name) {
    const command = Command.createInline(
      range,
      (command) => release(this.document, command, range, name),
    );
    this.#push(command);
    return command.getPostRange();
  }

  // Bindable function to either capture or release a `range` of text.
  style(range, name) {
    if (findNamedAncestor(range.at.container, name)) {
      return this.release(range, name);
    } else {
      return this.capture(range, name);
    }
  }

  // Bindable function to create a sibling of the first selected element.
  createChildOrig(beforeRange) {
    const { range, element, target } = this.#createChildLI(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.#doInsertBlock(command, range, element, target),
      );
      this.#push(command);
      return command.getPostRange();
    }
  }

  // Bindable function to create a sibling of the first selected element.
  createSiblingOrig(beforeRange) {
    const { range, element, target } = this.#createSiblingLI(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.#doInsertBlock(command, range, element, target),
      );
      this.#push(command);
      return command.getPostRange();
    }
  }

  #toSelectable(range) {
    return Range.over(range.at.toElement().closest(selectableSelector));
  }

  #createChild(command, range) {
    const target = range.at.reference;

    if (target.nodeName === "LI" || target.nodeName === "ARTICLE") {
      let element = this.#createLI(this.#createP(this.#createTextNode("")));

      if (target.childElementCount === 1) {
        element = this.#createUL(element);
        range = Range.of(Point.of(null, target));
      } else {
        range = Range.of(Point.of(target.children[1].firstElementChild));
      }
      return this.#toSelectable(this.#replace(command, range, element));
    }
    throw new Error(`Can't create child at ${target.nodeName}`);
  }

  #createSibling(command, range) {
    const target = range.at.reference;
    const parent = range.at.container;

    if (target.nodeName === "LI") {
      const element = this.#createLI(this.#createP(this.#createTextNode("")));

      if (range.isEmpty()) {
        range = Range.of(Point.of(target.nextElementSibling, parent));
      }
      return this.#toSelectable(this.#replace(command, range, element));
    }
    throw new Error(`Can't create sibling at ${target.nodeName}`);
  }

  // Bindable function to create a child block.
  createChild(preRange) {
    try {
      const command = Command.createBlock(
        preRange,
        (command) => this.#createChild(command, preRange),
      );
      this.#push(command);
      return command.getPostRange();
    } catch (e) {
      console.error(e);
    }
  }

  // Bindable function to create a sibling block.
  createSibling(preRange) {
    try {
      const command = Command.createBlock(
        preRange,
        (command) => this.#createSibling(command, preRange),
      );
      this.#push(command);
      return command.getPostRange();
    } catch (e) {
      console.error(e);
    }
  }

  // Bindable function to delete selected elements.
  deleteBlock(beforeRange) {
    const { range, element, target } = this.#deleteBlockAll(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.#doDeleteBlock(command, range, element, target),
      );
      this.#push(command);
      return command.getPostRange();
    }
  }

  // Bindable function to replace selected elements with clipboard contents.
  pasteBlock(beforeRange, data) {
    const { range, elements } = this.#pasteBlockAll(beforeRange, data);

    if (range && elements.length > 0) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.#doReplaceBlock(command, range, elements),
      );
      this.#push(command);
      return command.getPostRange();
    }
  }

  // Bindable function to copy selected elements to the clipboard.
  copyBlock(beforeRange, data) {
    const elements = normalizeNodes(beforeRange.siblings());
    const html = elements.map((element) => element.outerHTML).join("");
    const plain = elements.map((element) => element.textContent).join("\n");

    data.clearData();
    data.setData("text/html", html);
    data.setData("text/plain", plain);
  }

  // Bindable function to cut selected elements to the clipboard.
  cutBlock(beforeRange, data) {
    this.copyBlock(beforeRange, data);
    return this.deleteBlock(beforeRange);
  }

  // Bindable function to set selected elements to headings.
  heading(range) {
    return this.#renameContained(range, "H1");
  }

  // Bindable function to set selected elements to body text.
  paragraph(range) {
    return this.#renameContained(range, "P");
  }

  // Bindable function to set the containing list to OL.
  ordered(range) {
    return this.#renameContainer(range, "OL");
  }

  // Bindable function to set the containing list to UL.
  unordered(range) {
    return this.#renameContainer(range, "UL");
  }

  // Bindable function to style inline text CODE.
  code(range) {
    return this.style(range, "CODE");
  }

  // Bindable function to style inline text EM.
  em(range) {
    return this.style(range, "EM");
  }

  // Bindable function to style inline text STRONG.
  strong(range) {
    return this.style(range, "STRONG");
  }

  // Pops an undo command, applies it, and pushes it onto the redo stack.
  undo() {
    if (this.undoStack.length > 0) {
      const command = this.undoStack.pop();
      command.undo();
      this.redoStack.push(command);
      return command;
    } else {
      this.bell();
    }
  }

  // Pops a redo command, applies it, and pushes it onto the undo stack.
  redo() {
    if (this.redoStack.length > 0) {
      const command = this.redoStack.pop();
      command.do();
      this.undoStack.push(command);
      return command;
    } else {
      this.bell();
    }
  }

  // Purges the undo and redo stacks (e.g. when the document is replaced).
  purge() {
    this.undoStack = [];
    this.redoStack = [];
  }

  // Alert sound.
  bell() {
    this.alert.bell();
  }
}
