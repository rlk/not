export class Editor {
  constructor(document) {
    this.document = document;
    this.undoStack = [];
    this.redoStack = [];
  }

  selectStart(element, index) {
    this.startElement = element;
    this.startIndex = index;
  }

  selectEnd(element, index) {
    this.endElement = element;
    this.endIndex = index;
  }

  strong() {
    const strong = this.document.createElement('strong');
  }
}
