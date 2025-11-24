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

  createBlockElement(name) {
    const element = this.document.createElement(name);
    const text = this.document.createTextNode("");
    element.setAttribute("contenteditable", "plaintext-only");
    element.appendChild(text);
    return element;
  }

  // TODO: abstract this awful range conversion.
  createBlock(range) {
    const target = this.createBlockElement("p");
    const command = Command.create(true, range, (command, range) => {
      const where = Range.at(range.end);
      const _result = replace(this.document, command, where, target);
      return Range.from(
        Point.at(target.parentNode, target),
        Point.at(target.parentNode, target.nextElementSibling),
      );
    });
    this.push(command);
    return command.afterState();
  }

  // TODO: abstract this awful range conversion.
  deleteBlock(range) {
    const command = Command.create(true, range, (command, range) => {
      const target = range.start.reference.previousElementSibling ??
        range.end.reference;
      const _result = replace(this.document, command, range, null);
      return Range.from(
        Point.at(target.parentNode, target),
        Point.at(target.parentNode, target.nextElementSibling),
      );
    });
    this.push(command);
    return command.afterState();
  }

  cutBlock(range, data) {
    this.copyBlock(range, data);
    return deleteBlock(range);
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

  pasteBlock(range, data) {
    console.log("paste: ", data.types);
    this.dumpData(data);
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
