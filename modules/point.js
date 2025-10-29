export default class Point {
  constructor(container, reference) {
    this.container = container;
    this.reference = reference;
  }

  static from(container, reference) {
    return new Point(container, reference);
  }

  static fromElementQuery(document, containerSelector, referenceSelector) {
    return new Point(
      document.querySelector(containerSelector),
      document.querySelector(referenceSelector),
    );
  }

  static fromElementIndex(document, containerSelector, index) {
    return new Point(
      document.querySelector(containerSelector),
      document.querySelector(containerSelector).childNodes.item(index),
    );
  }

  static fromTextIndex(document, parentSelector, index) {
    return new Point(document.querySelector(parentSelector).firstChild, index);
  }

  doString() {
    const container = nodeToString(this.container, "  ");
    return (this.container.nodeType !== 1)
      ? `container:${container}reference:${reference}`
      : `container:${container}reference:${nodeToString(this.container, "  ")}`;
  }
}
