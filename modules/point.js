import { nodeToString } from "./document.js";
import { expect } from "@std/expect";

export class Point {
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

  toString(i = "") {
    const str = this.container.outerHTML;
    return (this.container.nodeType !== 1)
      ? `${i}container: ${str}\n${i}reference: ${this.reference}\n`
      : `${i}container: ${str}\n${i}reference: ${this.reference?.outerHTML}\n`;
  }

  equals(that) {
    return this.container === that.container &&
      this.reference === that.reference;
  }
}

export function toEqualPoint(context, want) {
  const a = context.value.toString("  ");
  const b = want.toString("  ");
  if (context.value.equals(want)) {
    return {
      message: () => `Expected\n${a}not to equal\n${b}`,
      pass: true,
    };
  } else {
    return {
      message: () => `Expected\n${a}to equal\n${b}`,
      pass: false,
    };
  }
}
