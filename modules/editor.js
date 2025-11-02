import { Alert } from "./alert.js";
import { capture, findNamedAncestor, replace, release } from "./document.js";
import { Assign, Command } from "./operation.js";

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
    const command = new Command();
    replace(this.document, command, range, this.document.createTextNode(text));
    this.undoStack.push(command);
  }

  delete(range) {
    const command = new Command();
    replace(this.document, command, range, null);
    this.undoStack.push(command);
  }

  style(range, name) {
    const command = new Command();
    if (findNamedAncestor(range.start.container, name)) {
      release(this.document, command, range, name);
    } else {
      capture(this.document, command, range, name);
    }
    this.undoStack.push(command);
  }

  code(range) {
    this.style(range, "CODE");
  }

  em(range) {
    this.style(range, "EM");
  }

  strong(range) {
    this.style(range, "STRONG");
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
