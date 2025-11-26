// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Alert } from "./alert.js";
import { capture, findNamedAncestor, release, replace } from "./document.js";
import { Command } from "./command.js";
import { Point } from "./point.js";
import { Range } from "./range.js";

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
    const command = Command.create(
      false,
      range,
      (command, range) => replace(this.document, command, range, node),
    );
    this.push(command);
    return command.afterState();
  }

  delete(range) {
    const command = Command.create(
      false,
      range,
      (command, range) => replace(this.document, command, range, null),
    );
    this.push(command);
    return command.afterState();
  }

  capture(range, name) {
    const command = Command.create(
      false,
      range,
      (command, range) => capture(this.document, command, range, name),
    );
    this.push(command);
    return command.afterState();
  }

  release(range, name) {
    const command = Command.create(
      false,
      range,
      (command, range) => release(this.document, command, range, name),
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

  createElement(name, text) {
    const element = this.document.createElement(name);
    const textNode = this.document.createTextNode(text ?? "");
    element.setAttribute("contenteditable", "plaintext-only");
    element.appendChild(textNode);
    return element;
  }

  // TODO: This will have to traverse the tree.
  parseElements(context, data) {
    const range = this.document.createRange();
    range.selectNode(context);

    const fragment = range.createContextualFragment(data.getData("text/html"));
    return Array.from(fragment.children)
      .filter(isAllowed)
      .map(removeAttributes)
      .map(addAttributes);
      // TODO: delete useless textNodes
  }

  // Inserts `element` after `range` and returns the range of `element`.
  documentInsertBlock(command, range, element) {
    replace(this.document, command, Range.at(range.end), element);
    return Range.of(element);
  }

  // Deletes `range` and returns a reasonable remaining range.
  documentDeleteBlock(command, range) {
    const beforeRange = deleteBeforeRange(range);
    const afterRange = deleteAfterRange(beforeRange);
    replace(this.document, command, beforeRange, null);
    return afterRange;
  }

  // Replaces `range` with `element` and returns the range of `element`.
  documentReplaceBlock(command, range, element) {
    replace(this.document, command, range, element);
    return Range.of(element);
  }

  createBlock(range) {
    const element = this.createElement("p");
    const command = Command.create(
      true,
      range,
      (command, range) => this.documentInsertBlock(command, range, element),
    );
    this.push(command);
    return command.afterState();
  }

  deleteBlock(range) {
    const command = Command.create(
      true,
      range,
      (command, range) => this.documentDeleteBlock(command, range),
    );
    this.push(command);
    return command.afterState();
  }

  pasteBlock(range, data) {
    const elements = this.parseElements(range.start.container, data);
    if (elements.length > 0) {
      const command = Command.create(
        true,
        range,
        (command, range) => {
          const head = elements[0];
          const tail = elements.slice(1);
          let current = this.documentReplaceBlock(command, range, head);
          for (const element of tail) {
            current = this.documentInsertBlock(command, current, element);
          }
          return current;
        },
      );
      this.push(command);
      return command.afterState();
    }
  }

  copyBlock(range, data) {
    const elements = Array.from(range.elementSiblings());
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

  dumpData(data) {
    if (data.getData("text/plain")) {
      console.log("text/plain:", data.getData("text/plain"));
    }
    if (data.getData("text/html")) {
      console.log("text/html:", data.getData("text/html"));
    }
    if (data.getData("text/rtf")) {
      console.log("text/rtf:", data.getData("text/rtf"));
    }
  }
}

// TODO: make certain this terminates.
function deleteBeforeRange(range) {
  if (range.isAllSiblings(range)) {
    return deleteBeforeRange(Range.of(range.start.container));
  }
  return range;
}

function deleteAfterRange(range) {
  return Range.of(
    range.start.reference.previousElementSibling ||
      range.end.reference,
  );
}

function isAllowed(element) {
  return ["H1", "H2", "H3", "H4", "H5", "LI", "OL", "P", "UL"].includes(
    element.tagName,
  );
}

function removeAttributes(element) {
  element.getAttributeNames().forEach((attr) => element.removeAttribute(attr));
  return element;
}

function addAttributes(element) {
  if (["H1", "H2", "H3", "H4", "H5", "P"].includes(element.tagName)) {
    element.setAttribute("contenteditable", "plaintext-only");
  }
  return element;
}
