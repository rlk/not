import { Alert } from "./alert.js";
import { capture, findNamedAncestor, release, replace } from "./document.js";
import { Command } from "./operation.js";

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
    const node = this.document.createTextNode(text);
    const command = new Command(range);
    const result = replace(this.document, command, range, node);
    this.push(command.withAfterRange(result));
    return result;
  }

  delete(range) {
    const command = new Command(range);
    const result = replace(this.document, command, range, null);
    this.push(command.withAfterRange(result));
    return result;
  }

  style(range, name) {
    const command = new Command(range);
    let result;
    if (findNamedAncestor(range.start.container, name)) {
      result = release(this.document, command, range, name);
    } else {
      result = capture(this.document, command, range, name);
    }
    this.push(command.withAfterRange(result));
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
}
