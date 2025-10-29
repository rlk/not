import { nodeToString } from "./document.js";
import { expect } from "@std/expect";

export default class Point {
  constructor(container, reference) {
    expect(container.nodeType === 1).toEqual(typeof reference === "object");
    expect(container.nodeType === 3).toEqual(typeof reference === "number");

    this.container = container;
    this.reference = reference;
  }

  static at(container, reference) {
    return new Point(container, reference);
  }

  static fromQuery(document, containerSelector, referenceSelector) {
    return Point.at(
      document.querySelector(containerSelector),
      document.querySelector(referenceSelector),
    );
  }

  static fromQueryIndex(document, containerSelector, index) {
    return Point.at(
      document.querySelector(containerSelector),
      document.querySelector(containerSelector).childNodes.item(index),
    );
  }

  static fromQueryIndexOffset(document, containerSelector, index, offset) {
    return Point.at(
      document.querySelector(containerSelector).childNodes.item(index),
      offset,
    );
  }

  toString() {
    const str = nodeToString(this.container, "  ");
    return (this.container.nodeType !== 1)
      ? `container:\n${str}reference:\n${reference}`
      : `container:\n${str}reference:\n${nodeToString(this.reference, "  ")}`;
  }
}
