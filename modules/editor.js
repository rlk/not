import { Alert } from "./alert.js";
import { capture, findNamedAncestor, replace, release } from "./document.js";
import { Assign, Command } from "./operation.js";
import { Range } from "./range.js";

export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
    this.alert = new Alert();
  }

  bell() {
    this.alert.bell();
  }

  insert(range, text) {
    const node = this.document.createTextNode(text);
    const command = new Command();
    const result = replace(this.document, command, range, node);
    this.undoStack.push(command);
    return result;
  }

  delete(range) {
    const command = new Command();
    const result = replace(this.document, command, range, null);
    this.undoStack.push(command);
    return result;
  }

  style(range, name) {
    const command = new Command();
    let result;
    if (findNamedAncestor(range.start.container, name)) {
      result = release(this.document, command, range, name);
    } else {
      result = capture(this.document, command, range, name);
    }
    this.undoStack.push(command);
    return result;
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
    if (this.undoStack.length === 0) {
      this.bell();
    } else {
      const command = this.undoStack.pop();
      command.undo();
      this.redoStack.push(command);
    }
  }

  redo() {
    if (this.redoStack.length === 0) {
      this.bell();
    } else {
      const command = this.redoStack.pop();
      command.do();
      this.undoStack.push(command);
    }
  }
}
