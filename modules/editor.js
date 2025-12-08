// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { nodeToString } from "./document.js";
import { Alert } from "./alert.js";
import { capture, release, rename, replace } from "./change.js";
import { Command } from "./command.js";
import { Point } from "./point.js";
import { Range } from "./range.js";
import {
  findNamedAncestor,
  headingSelector,
  nextMatch,
  normalizeNodes,
  previousMatch,
} from "./document.js";
import { isEditable, isList, isSelectable } from "./selection.js";

export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
    this.alert = new Alert();
  }

  // Pushes the `next` command onto the undo stack.
  push(next) {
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

  createTextNode(text = "") {
    return this.document.createTextNode(text);
  }

  createElement(localName, ...children) {
    const element = this.document.createElement(localName);
    element.append(...children);
    return element;
  }

  createEditableElement(localName, ...children) {
    const element = this.createElement(localName, ...children);
    element.setAttribute("contenteditable", "plaintext-only");
    return element;
  }

  createP(...children) {
    return this.createEditableElement("P", ...children);
  }

  createLI(...children) {
    return this.createElement("LI", ...children);
  }

  createTD(...children) {
    return this.createElement("TD", ...children);
  }

  createUL(...children) {
    return this.createElement("UL", ...children);
  }

  // Inserts `element` after `range` and returns the range at `element`.
  doInsertBlock(command, range, element, target) {
    replace(this.document, command, range, element);
    return Range.over(target || element);
  }

  // Replaces `range` with `elements` and returns the range at `elements`.
  doReplaceBlock(command, range, elements) {
    replace(this.document, command, range, ...elements);
    this.renameAllHeadings(command);
    return Range.from(Point.at(elements[0]), range.end);
  }

  // Deletes `range` and returns the range at `element`.
  doDeleteBlock(command, range, element, target) {
    replace(this.document, command, range);
    return Range.at(target || element);
  }

  // Context-aware function to add a new LI as a child at `range`.
  createChildLI(range) {
    if (
      range.start.reference.nodeName === "BODY" ||
      range.start.reference.nodeName === "LI"
    ) {
      const element = this.createLI(this.createP(this.createTextNode("")));
      if (range.start.reference.childElementCount === 1) {
        return {
          range: Range.of(Point.of(range.start.reference, null)),
          element: this.createUL(element),
          target: element,
        };
      } else {
        return {
          range: Range.of(Point.of(
            range.start.reference.children[1],
            range.start.reference.children[1].firstElementChild,
          )),
          element: element,
          target: element,
        };
      }
    }
  }

  // Context-aware function to add a new LI as a sibling at `range`.
  createSiblingLI(range) {
    if (range.start.reference.nodeName === "LI") {
      const element = this.createLI(this.createP(this.createTextNode("")));
      if (range.isEmpty()) {
        return {
          range: Range.of(Point.of(
            range.start.container,
            range.start.reference.nextElementSibling,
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
  }

  // Context-aware function to delete all blocks in `range`.
  deleteBlockAll(range) {
    if (range.isEmpty()) {
      return this.deleteBlockAll(Range.over(range.start.reference));
    }
    if (range.isAllSiblings(range)) {
      return this.deleteBlockAll(Range.over(range.start.container));
    }
    return {
      range: range,
      element: null,
      target: previousMatch(range.start.reference, isSelectable),
    };
  }

  // Context-aware function to paste clipboard `data` over `range`.
  pasteBlockAll(range, data) {
    const start = this.document.createRange();
    start.selectNode(range.start.container);

    const fragment = start.createContextualFragment(data.getData("text/html"));
    const elements = normalizeNodes(fragment.children);

    if (range.isEmpty()) {
      return {
        range: Range.of(Point.of(
          range.start.container,
          range.start.reference.nextElementSibling,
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

  // Renaming function for a single heading element.
  renameHeading(command, element) {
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
  renameAllHeadings(command) {
    this.document.querySelectorAll(headingSelector).forEach((element) =>
      this.renameHeading(command, element)
    );
  }

  // Renaming function for a list of elements.
  renameElements(range, name, elements) {
    if (elements.length > 0) {
      const first = range.start.reference;
      const next = range.end.reference;
      const command = Command.createBlock(
        range,
        (command) => {
          elements.forEach((element) => {
            rename(this.document, command, element, name);
          });
          this.renameAllHeadings(command);

          return Range.from(
            Point.of(first.parentNode, first),
            Point.of(first.parentNode, next),
          );
        },
      );
      this.push(command);
      return command.getPostRange();
    }
  }

  // Renaming function for content elements.
  renameContained(range, name) {
    return this.renameElements(
      range,
      name,
      Array.from(range.siblings())
        .filter((element) =>
          isSelectable(element) &&
          element.childElementCount > 0 &&
          element.firstChild.nodeName !== name
        )
        .map((element) => element.firstChild),
    );
  }

  // Renaming function for list elements.
  renameContainer(range, name) {
    return this.renameElements(
      range,
      name,
      Array.from([range.start.container]).filter((element) => isList(element)),
    );
  }

  // Bindable function to insert `text` over a `range` in inline mode.
  insert(range, text) {
    const node = this.createTextNode(text);
    const command = Command.createInline(
      range,
      (command) => replace(this.document, command, range, node),
    );
    this.push(command);
    return command.getPostRange();
  }

  // Bindable function to delete a `range` of text in inline mode.
  delete(range) {
    const command = Command.createInline(
      range,
      (command) => replace(this.document, command, range),
    );
    this.push(command);
    return command.getPostRange();
  }

  // Bindable function to capture a `range` of text with a new `name` element.
  capture(range, name) {
    const command = Command.createInline(
      range,
      (command) => capture(this.document, command, range, name),
    );
    this.push(command);
    return command.getPostRange();
  }

  // Bindable function to releases a `range` of text from any `name` element.
  release(range, name) {
    const command = Command.createInline(
      range,
      (command) => release(this.document, command, range, name),
    );
    this.push(command);
    return command.getPostRange();
  }

  // Bindable function to either capture or release a `range` of text.
  style(range, name) {
    if (findNamedAncestor(range.start.container, name)) {
      return this.release(range, name);
    } else {
      return this.capture(range, name);
    }
  }

  // Bindable function to create a sibling of the first selected element.
  createChild(beforeRange) {
    const { range, element, target } = this.createChildLI(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.doInsertBlock(command, range, element, target),
      );
      this.push(command);
      return command.getPostRange();
    }
  }

  // Bindable function to create a sibling of the first selected element.
  createSibling(beforeRange) {
    const { range, element, target } = this.createSiblingLI(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.doInsertBlock(command, range, element, target),
      );
      this.push(command);
      return command.getPostRange();
    }
  }

  // Bindable function to delete selected elements.
  deleteBlock(beforeRange) {
    const { range, element, target } = this.deleteBlockAll(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.doDeleteBlock(command, range, element, target),
      );
      this.push(command);
      return command.getPostRange();
    }
  }

  // Bindable function to replace selected elements with clipboard contents.
  pasteBlock(beforeRange, data) {
    const { range, elements } = this.pasteBlockAll(beforeRange, data);

    if (range && elements.length > 0) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.doReplaceBlock(command, range, elements),
      );
      this.push(command);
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
    if (range.isEmpty()) {
      return this.renameContained(Range.over(range.start.reference), "H1");
    } else {
      return this.renameContained(range, "H1");
    }
  }

  // Bindable function to set selected elements to body text.
  paragraph(range) {
    if (range.isEmpty()) {
      return this.renameContained(Range.over(range.start.reference), "P");
    } else {
      return this.renameContained(range, "P");
    }
  }

  // Bindable function to set the containing list to OL.
  ordered(range) {
    return this.renameContainer(range, "OL");
  }

  // Bindable function to set the containing list to UL.
  unordered(range) {
    return this.renameContainer(range, "UL");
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

  // Alert sound.
  bell() {
    this.alert.bell();
  }
}
