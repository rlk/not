import { enclose } from "./document.js";
import { Command } from "./operation.js";

export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
  }

  strong(range) {
    const command = new Command();
    enclose(this.document, command, { start: range[0], end: range[1] }, "strong");
    this.undoStack.push(command);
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
