// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Alert } from "./alert.js";
import { capture, findNamedAncestor, release, replace } from "./document.js";
import { Command } from "./command.js";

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
    const command = Command.create(range, (command, range) =>
      replace(this.document, command, range, node)
    );
    this.push(command);
    return command.afterRange;
  }

  delete(range) {
    const command = Command.create(range, (command, range) =>
      replace(this.document, command, range, null)
    );
    this.push(command);
    return command.afterRange;
  }

  capture(range, name) {
    const command = Command.create(range, (command, range) =>
      capture(this.document, command, range, name)
    );
    this.push(command);
    return command.afterRange;
  }

  release(range, name) {
    const command = Command.create(range, (command, range) =>
      release(this.document, command, range, name)
    );
    this.push(command);
    return command.afterRange;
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
      const result = command.undo();
      this.redoStack.push(command);
      return result;
    } else {
      this.bell();
    }
  }

  redo() {
    if (this.redoStack.length > 0) {
      const command = this.redoStack.pop();
      const result = command.do();
      this.undoStack.push(command);
      return result;
    } else {
      this.bell();
    }
  }

  createEditable(range) {
    const command = Command.create(range, (command, range) =>
      replace(this.document, command, range, this.createEditableElement("p"))
    );
    this.push(command);
    return command.afterRange;
  }

  deleteEditable(range) {
    const command = Command.create(range, (command, range) =>
      replace(this.document, command, range, null)
    );
    this.push(command);
    return command.afterRange;
  }

  createEditableElement(name) {
    const element = this.document.createElement(name);
    element.setAttribute("contenteditable", "plaintext-only");
    return element;
  }
}

