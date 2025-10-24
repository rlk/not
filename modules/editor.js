import { enclose, pointToString } from "./document.js";
import { Command } from "./operation.js";

export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
  }

  strong(range) {
    const command = new Command();
    enclose(this.document, command, range, "strong");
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
