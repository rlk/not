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

  bell() {
    this.alert.bell();
  }

  insert(range, text) {
    const node = this.document.createTextNode(text); // TODO: loft
    const command = Command.createInline(
      range,
      (command) => replace(this.document, command, range, node),
    );
    this.push(command);
    return command.afterState();
  }

  delete(range) {
    const command = Command.createInline(
      range,
      (command) => replace(this.document, command, range),
    );
    this.push(command);
    return command.afterState();
  }

  capture(range, name) {
    const command = Command.createInline(
      range,
      (command) => capture(this.document, command, range, name),
    );
    this.push(command);
    return command.afterState();
  }

  release(range, name) {
    const command = Command.createInline(
      range,
      (command) => release(this.document, command, range, name),
    );
    this.push(command);
    return command.afterState();
  }

  style(range, name) {
    if (findNamedAncestor(range.start.container, name)) {
      return this.release(range, name);
    } else {
      return this.capture(range, name);
    }
  }

  code(range) {
    return this.style(range, "CODE");
  }

  em(range) {
    return this.style(range, "EM");
  }

  strong(range) {
    return this.style(range, "STRONG");
  }

  undo() {
    if (this.undoStack.length > 0) {
      const command = this.undoStack.pop();
      command.undo();
      this.redoStack.push(command);
      return command.beforeState();
    } else {
      this.bell();
    }
  }

  redo() {
    if (this.redoStack.length > 0) {
      const command = this.redoStack.pop();
      command.do();
      this.undoStack.push(command);
      return command.afterState();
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
    return this.createEditableElement("p", ...children);
  }

  createLI(...children) {
    return this.createElement("li", ...children);
  }

  createTD(...children) {
    return this.createElement("td", ...children);
  }

  createUL(...children) {
    return this.createElement("ul", ...children);
  }

  // Inserts `element` after `range` and returns the range at `element`.
  documentInsertBlock(command, range, element, target) {
    replace(this.document, command, range, element);
    return Range.over(target || element);
  }

  // Replaces `range` with `elements` and returns the range at `elements`.
  documentReplaceBlock(command, range, elements) {
    replace(this.document, command, range, ...elements);
    return Range.from(Point.at(elements[0]), range.end);
  }

  // Deletes `range` and returns the range at `element`.
  documentDeleteBlock(command, range, element, target) {
    replace(this.document, command, range);
    return Range.at(target || element);
  }

  createChild(beforeRange) {
    const { range, element, target } = this.createChildLI(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.documentInsertBlock(command, range, element, target),
      );
      this.push(command);
      return command.afterState();
    }
  }

  createSibling(beforeRange) {
    const { range, element, target } = this.createSiblingLI(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.documentInsertBlock(command, range, element, target),
      );
      this.push(command);
      return command.afterState();
    }
  }

  deleteBlock(beforeRange) {
    const { range, element, target } = this.deleteBlockAll(beforeRange);

    if (range) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.documentDeleteBlock(command, range, element, target),
      );
      this.push(command);
      return command.afterState();
    }
  }

  pasteBlock(beforeRange, data) {
    const { range, elements } = this.pasteBlockAll(beforeRange, data);

    if (range && elements.length > 0) {
      const command = Command.createBlock(
        beforeRange,
        (command) => this.documentReplaceBlock(command, range, elements),
      );
      this.push(command);
      return command.afterState();
    }
  }

  copyBlock(range, data) {
    const elements = normalizeNodes(range.elementSiblings());
    const html = elements.map((element) => element.outerHTML).join("");
    const plain = elements.map((element) => element.textContent).join("\n");

    data.clearData();
    data.setData("text/html", html);
    data.setData("text/plain", plain);

    return undefined;
  }

  cutBlock(range, data) {
    this.copyBlock(range, data);
    return this.deleteBlock(range);
  }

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

  renameHeadings(command) {
    this.document.querySelectorAll(headingSelector).forEach((element) => {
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
    });
  }

  renameElements(range, name, targets) {
    if (targets.length > 0) {
      const command = Command.createBlock(
        range,
        (command) => {
          targets.forEach((element) => {
            rename(this.document, command, element, name);
          });
          this.renameHeadings(command);
          return range;
        },
      );
      this.push(command);
      return command.afterState();
    }
    return range;
  }

  renameContained(range, name) {
    return this.renameElements(
      range,
      name,
      Array.from(range.elementSiblings())
        .filter((element) =>
          isSelectable(element) &&
          element.childElementCount > 0 &&
          element.firstChild.nodeName !== name
        )
        .map((element) => element.firstChild),
    );
  }

  renameContainer(range, name) {
    return this.renameElements(
      range,
      name,
      Array.from([range.start.container]).filter((element) => isList(element)),
    );
  }

  heading(range) {
    if (range.isEmpty()) {
      return this.renameContained(Range.over(range.start.reference), "H1");
    } else {
      return this.renameContained(range, "H1");
    }
  }

  paragraph(range) {
    if (range.isEmpty()) {
      return this.renameContained(Range.over(range.start.reference), "P");
    } else {
      return this.renameContained(range, "P");
    }
  }

  ordered(range) {
    return this.renameContainer(range, "OL");
  }

  unordered(range) {
    return this.renameContainer(range, "UL");
  }
}
