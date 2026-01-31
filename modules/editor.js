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
  listSelector,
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

  #overSelectable(range) {
    return Range.over(range.at.toElement().closest(selectableSelector));
  }

  #atSelectable(range) {
    return Range.of(Point.of(range.at.toElement().closest(selectableSelector)));
  }

  #createElementsFromData(parent, data) {
    const range = this.document.createRange();
    range.selectNode(parent);

    const fragment = range.createContextualFragment(data.getData("text/html"));
    return normalizeNodes(fragment.children);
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

  #createOL(...children) {
    return this.#createElement("OL", ...children);
  }

  #replace(command, range, ...nodes) {
    return replace(this.document, command, range, ...nodes);
  }

  #createChild(command, range) {
    const target = range.at.reference;

    if (target.nodeName === "LI" || target.nodeName === "ARTICLE") {
      let element = this.#createLI(this.#createP(this.#createTextNode("")));

      if (target.childElementCount === 1) {
        element = this.#createOL(element);
        range = Range.of(Point.of(null, target));
      } else {
        range = Range.of(Point.of(target.children[1].firstElementChild));
      }
      return this.#overSelectable(this.#replace(command, range, element));
    }
    throw new Error(`Can't create a child at ${target.nodeName}`);
  }

  #createSibling(command, range) {
    const target = range.at.reference;
    const parent = range.at.container;

    if (target.nodeName === "LI") {
      const element = this.#createLI(this.#createP(this.#createTextNode("")));

      if (range.isEmpty()) {
        range = Range.of(Point.of(target.nextElementSibling, parent));
      }
      return this.#overSelectable(this.#replace(command, range, element));
    }
    throw new Error(`Can't create a sibling at ${target.nodeName}`);
  }

  #deleteBlock(command, range) {
    const target = range.at.reference;
    const parent = range.at.container;
    const result = Range.of(Point.of(previousMatch(target, isSelectable)));

    if (target.nodeName === "LI") {
      if (range.isEmpty()) {
        range = Range.over(target);
      }
      if (range.isAllSiblings()) {
        range = Range.over(parent);
      }
      this.#overSelectable(this.#replace(command, range));
      return result;
    }
    throw new Error(`Can't paste a block at ${target.nodeName}`);
  }

  #pasteBlock(command, range, data) {
    const target = range.at.reference;
    const parent = range.at.container;

    if (target.nodeName === "LI") {
      const elements = this.#createElementsFromData(parent, data);

      if (range.isEmpty()) {
        range = Range.of(Point.of(target.nextElementSibling, parent));
      }
      return this.#overSelectable(this.#replace(command, range, ...elements));
    }
    throw new Error(`Can't paste a block at ${target.nodeName}`);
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

  #restyleContainer(range, deep, style) {
    const container = range.at.reference.closest(listSelector);
    if (container && !container.classList.contains(style)) {
      const command = Command.createBlock(range, (command) => {
        if (deep) {
          Array.from(container.querySelectorAll(listSelector)).forEach(
            (element) => {
              command.attribute(element, "class", style);
            },
          );
        }
        command.attribute(container, "class", style);
        return range;
      });
      this.#push(command);
      return command.getPostRange();
    }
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
  deleteBlock(preRange) {
    try {
      const command = Command.createBlock(
        preRange,
        (command) => this.#deleteBlock(command, preRange),
      );
      this.#push(command);
      return command.getPostRange();
    } catch (e) {
      console.error(e);
    }
  }

  // Bindable function to replace selected elements with clipboard contents.
  pasteBlock(preRange, data) {
    try {
      const command = Command.createBlock(
        preRange,
        (command) => this.#pasteBlock(command, preRange, data),
      );
      this.#push(command);
      return command.getPostRange();
    } catch (e) {
      console.error(e);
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

  // Bindable function to set the container class to ordered.
  ordered(range, deep) {
    return this.#restyleContainer(range, deep, "ordered");
  }

  // Bindable function to set the container class to unordered.
  unordered(range, deep) {
    return this.#restyleContainer(range, deep, "unordered");
  }

  // Bindable function to set the container class to table.
  table(range, deep) {
    return this.#restyleContainer(range, deep, "table");
  }

  // Bindable function to set the container class to flat.
  flat(range, deep) {
    return this.#restyleContainer(range, deep, "flat");
  }

  // Bindable function to style inline text A.
  a(range) {
    range = this.style(range, "A");

    const a = range.at.container.parentElement;
    if (a.tagName === "A") {
      a.setAttribute("href", "http://www.example.com");
    }

    return range;
  }

  // Bindable function to style inline text EM.
  em(range) {
    return this.style(range, "EM");
  }

  // Bindable function to style inline text B.
  b(range) {
    return this.style(range, "B");
  }

  // Bindable function to style inline text I.
  i(range) {
    return this.style(range, "I");
  }

  // Bindable function to style inline text U.
  u(range) {
    return this.style(range, "U");
  }

  // Bindable function to style inline text S.
  s(range) {
    return this.style(range, "S");
  }

  // Bindable function to style inline text SUB.
  sub(range) {
    return this.style(range, "SUB");
  }

  // Bindable function to style inline text SUP.
  sup(range) {
    return this.style(range, "SUP");
  }

  // Bindable function to style inline text CODE.
  code(range) {
    return this.style(range, "CODE");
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
