import { capture, findNamedAncestor, release } from "./document.js";
import { Command } from "./operation.js";

export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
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
    const command = this.undoStack.pop();
    command.undo();
    this.redoStack.push(command);
  }

  redo() {
    const command = this.redoStack.pop();
    command.do();
    this.undoStack.push(command);
  }
}
