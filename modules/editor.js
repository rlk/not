export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
  }

  strong() {
    const selection = this.document.getSelection();

    for (let i = 0; i < selection.rangeCount; i++) {
      const range = selection.getRangeAt(i);
      const strong = this.document.createElement('strong');

      range.surroundContents(strong);
    }
  }
}
