// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Alert } from "./alert.js";
import { capture, release, rename, replace } from "./change.js";
import { Command } from "./command.js";
import { Point } from "./point.js";
import { Range } from "./range.js";
import { moveCount, moveNext, movePrevious } from "./block.js";
import {
  editableSelector,
  findNamedAncestor,
  headingSelector,
  isCollapsed,
  isList,
  isRoot,
  isSelectable,
  listSelector,
  normalizeNodes,
  previousMatch,
  selectableSelector,
  siblings,
} from "./document.js";

export class Editor {
  constructor(document, alert = new Alert(document)) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
    this.alert = alert;
  }

  // Pushes the next command onto the undo stack and returns its result range.
  // If possible, the next command is first merged with the last.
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

    return next.getRedoRange();
  }

  // Pushes the next command onto the undo stack and returns its result range.
  // Does not push if the command is empty.
  #pushNonEmpty(next) {
    if (next.operations.length > 0) {
      return this.#push(next);
    }
    return next.getRedoRange();
  }

  #overSelectable(range) {
    return Range.over(range.at.toElement().closest(selectableSelector));
  }

  #atSelectable(range) {
    return Range.of(Point.of(range.at.toElement().closest(selectableSelector)));
  }

  #createNodesFromData(parent, data) {
    const range = this.document.createRange();
    range.selectNode(parent);

    const input = data.getData("text/html") || data.getData("text/plain");
    const fragment = range.createContextualFragment(input);
    return normalizeNodes(fragment.childNodes);
  }

  #setDataFromRange(range, data) {
    const command = Command.create(range, false, (c) => {
      return capture(this.document, c, range, "span", editableSelector);
    });

    const span = command.getRedoRange().at.toElement().closest("span");
    if (span) {
      data.clearData();
      data.setData("text/html", span.innerHTML);
      data.setData("text/plain", span.textContent);
    }
    command.undo();
  }

  #createTextNode(text = "") {
    return this.document.createTextNode(text);
  }

  #createElement(localName, ...children) {
    const element = this.document.createElement(localName);
    element.append(...children);
    return element;
  }

  #createP(...children) {
    return this.#createElement("P", ...children);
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

  #createBefore(command, range) {
    const target = range.at.reference;
    const parent = range.at.container;

    if (target.nodeName === "LI") {
      const element = this.#createLI(this.#createP(this.#createTextNode("")));

      if (range.isEmpty()) {
        range = Range.of(Point.of(target, parent));
      }
      return this.#overSelectable(this.#replace(command, range, element));
    }
    throw new Error(`Can't create a sibling before ${target.nodeName}`);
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
    throw new Error(`Can't delete a block at ${target.nodeName}`);
  }

  #pasteBlock(command, range, data) {
    const target = range.at.reference;
    const parent = range.at.container;

    if (target.nodeName === "LI") {
      const elements = this.#createNodesFromData(parent, data);

      if (range.isEmpty()) {
        range = Range.of(Point.of(target.nextElementSibling, parent));
      }
      return this.#overSelectable(this.#replace(command, range, ...elements));
    }
    throw new Error(`Can't paste a block at ${target.nodeName}`);
  }

  #moveCount(command, range, dist) {
    const result = moveCount(command, range, dist);
    this.#renameAllHeadings(command);
    return result;
  }

  #movePrevious(command, range) {
    const result = movePrevious(command, range);
    this.#renameAllHeadings(command);
    return result;
  }

  #moveNext(command, range) {
    const result = moveNext(command, range);
    this.#renameAllHeadings(command);
    return result;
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
  #renameElements(range, mode, name, elements) {
    if (elements.length > 0) {
      const first = range.at.reference;
      const next = range.to.reference;
      const command = Command.create(
        range,
        mode,
        (c) => {
          elements.forEach((element) => {
            rename(this.document, c, element, name);
          });
          this.#renameAllHeadings(c);

          return Range.of(
            Point.of(first, first.parentNode),
            Point.of(next, first.parentNode),
          );
        },
      );
      return this.#push(command);
    }
  }

  #elements(range) {
    if (range.isInText()) {
      return Array.of(range.at.toElement().closest(selectableSelector));
    }
    if (range.isEmpty()) {
      return Array.of(range.at.reference);
    }
    return Array.from(range.siblings());
  }

  #selectables(range) {
    return (range.isEmpty() || range.isInText())
      ? Array.of(range.at.toElement().closest(selectableSelector))
      : Array.from(siblings(
        range.at.toElement().closest(selectableSelector),
        range.to.toElement().closest(selectableSelector),
      ));
  }

  // Toggle the collapsed / expanded state of selectable elements in a range.
  #toggleList(range, mode) {
    const elements = this.#selectables(range);
    if (elements.length > 0) {
      const command = Command.create(range, mode, (command) => {
        elements.forEach((element) => {
          if (isCollapsed(element)) {
            command.attribute(element, "data-collapsed", undefined);
          } else {
            command.attribute(element, "data-collapsed", "true");
          }
        });
        return range;
      });

      return this.#push(command);
    }
  }

  // Renaming function for content elements.
  #renameItem(range, mode, name) {
    const elements = this.#elements(range);
    return this.#renameElements(
      range,
      mode,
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

  #restyleHead(range, mode, style) {
    const elements = this.#elements(range);
    const command = Command.create(range, mode, (command) => {
      Array.from(elements).forEach((element) => {
        command.attribute(element, "class", style);
      });
    });
    return this.#push(command);
  }

  #restyleList(range, mode, deep, style) {
    const container = range.isInText()
      ? range.at.container.parentElement.closest(listSelector)
      : range.at.reference.closest(listSelector);

    if (container && !container.classList.contains(style)) {
      const command = Command.create(range, mode, (command) => {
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
      return this.#push(command);
    }
  }

  // Bindable function to insert `text` over a `range` in inline mode.
  insert(range, text) {
    const node = this.#createTextNode(text);
    return this.#push(Command.create(
      range,
      false,
      (c) => replace(this.document, c, range, node),
    ));
  }

  // Bindable function to delete a `range` of text in inline mode.
  delete(range) {
    return this.#push(Command.create(
      range,
      false,
      (c) => replace(this.document, c, range),
    ));
  }

  // Bindable function to paste into a `range` of text in inline mode.
  paste(range, data) {
    const parent = range.at.container;
    const nodes = this.#createNodesFromData(parent, data);
    return this.#push(Command.create(
      range,
      false,
      (c) => replace(this.document, c, range, ...nodes),
    ));
  }

  // Bindable function to copy a `range` of text in inline mode.
  copy(range, data) {
    this.#setDataFromRange(range, data);
    return range;
  }

  // Bindable function to cut a `range` of text in inline mode.
  cut(range, data) {
    return this.delete(this.copy(range, data));
  }

  // Bindable function to either capture or release a `range` of text.
  #style(range, mode, name) {
    return this.#push(Command.create(range, mode, (c) => {
      return findNamedAncestor(range.at.container, name)
        ? release(this.document, c, range, name)
        : capture(this.document, c, range, name);
    }));
  }

  // Bindable function to create a child block.
  createChild(range, mode) {
    return this.#push(
      Command.create(
        range,
        mode,
        (c) => this.#createChild(c, mode ? range : this.#atSelectable(range)),
      ),
    );
  }

  // Bindable function to create a sibling block.
  createSibling(range, mode) {
    return this.#push(
      Command.create(
        range,
        mode,
        (c) => this.#createSibling(c, mode ? range : this.#atSelectable(range)),
      ),
    );
  }

  // Bindable function to create a sibling before.
  createBefore(range, mode) {
    return this.#push(
      Command.create(
        range,
        mode,
        (c) => this.#createBefore(c, mode ? range : this.#atSelectable(range)),
      ),
    );
  }

  // Bindable function to delete selected elements.
  deleteBlock(range) {
    return this.#push(
      Command.create(range, true, (c) => this.#deleteBlock(c, range)),
    );
  }

  // Bindable function to replace selected elements with clipboard contents.
  pasteBlock(range, data) {
    return this.#push(
      Command.create(range, true, (c) => this.#pasteBlock(c, range, data)),
    );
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
  heading(range, mode) {
    return this.#renameItem(range, mode, "H1");
    // return this.#restyleHead(range, mode, "heading");
  }

  // Bindable function to set selected elements to body text.
  paragraph(range, mode) {
    return this.#renameItem(range, mode, "P");
    // return this.#restyleHead(range, mode, undefined);
  }

  // Bindable function to toggle selected elements collapsed class.
  toggle(range, mode) {
    return this.#toggleList(range, mode);
  }

  // Bindable function to set the list class to table.
  table(range, mode, deep) {
    return this.#restyleList(range, mode, deep, "table");
  }

  // Bindable function to set the list class to ordered (the default).
  ordered(range, mode, deep) {
    return this.#restyleList(range, mode, deep, undefined);
  }

  // Bindable function to set the list class to unordered.
  unordered(range, mode, deep) {
    return this.#restyleList(range, mode, deep, "unordered");
  }

  // Bindable function to set the list class to flat.
  flat(range, mode, deep) {
    return this.#restyleList(range, mode, deep, "flat");
  }

  // Bindable function to style inline text A.
  a(range, mode) {
    range = this.#style(range, mode, "A");

    const a = range.at.container.parentElement;
    if (a.tagName === "A") {
      a.setAttribute("target", "_blank");
      a.setAttribute("href", "http://www.example.com");
    }

    return range;
  }

  // Bindable function to style inline text OUTPUT.
  output(range, mode) {
    range = this.#style(range, mode, "OUTPUT");

    const output = range.at.container.parentElement;
    if (output.tagName === "OUTPUT") {
      output.setAttribute("data-expr", output.textContent);
    }

    return range;
  }

  // Bindable function to style inline text MARK.
  mark(range, mode) {
    return this.#style(range, mode, "MARK");
  }

  // Bindable function to style inline text B.
  b(range, mode) {
    return this.#style(range, mode, "B");
  }

  // Bindable function to style inline text I.
  i(range, mode) {
    return this.#style(range, mode, "I");
  }

  // Bindable function to style inline text U.
  u(range, mode) {
    return this.#style(range, mode, "U");
  }

  // Bindable function to style inline text S.
  s(range, mode) {
    return this.#style(range, mode, "S");
  }

  // Bindable function to style inline text SUB.
  sub(range, mode) {
    return this.#style(range, mode, "SUB");
  }

  // Bindable function to style inline text SUP.
  sup(range, mode) {
    return this.#style(range, mode, "SUP");
  }

  // Bindable function to style inline text CODE.
  code(range, mode) {
    return this.#style(range, mode, "CODE");
  }

  // Bindable function to set an attribute.
  attribute(range, element, name, value) {
    return this.#push(Command.create(
      range,
      false,
      (c) => {
        c.attribute(element, name, value);
        return range;
      },
    ));
  }

  // Move blocks through the DOM (push even if empty).
  move(range, dist) {
    return this.#push(
      Command.create(range, true, (c) => this.#moveCount(c, range, dist)),
    );
  }

  // Bindable function to move blocks up through the DOM.
  moveUp(range) {
    if (!isRoot(range.at.reference)) {
      return this.#pushNonEmpty(
        Command.create(range, true, (c) => this.#moveCount(c, range, -1)),
      );
    }
  }

  // Bindable function to move blocks down through the DOM.
  moveDown(range) {
    if (!isRoot(range.at.reference)) {
      return this.#pushNonEmpty(
        Command.create(range, true, (c) => this.#moveCount(c, range, +1)),
      );
    }
  }

  // Bindable function to move blocks up through the DOM.
  movePrevious(range) {
    if (!isRoot(range.at.reference)) {
      return this.#pushNonEmpty(
        Command.create(range, true, (c) => this.#movePrevious(c, range)),
      );
    }
  }

  // Bindable function to move blocks down through the DOM.
  moveNext(range) {
    if (!isRoot(range.at.reference)) {
      return this.#pushNonEmpty(
        Command.create(range, true, (c) => this.#moveNext(c, range)),
      );
    }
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
  refresh() {
    this.undoStack = [];
    this.redoStack = [];
  }

  // Alert sound.
  bell() {
    this.alert.bell();
  }
}
