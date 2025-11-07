import { Point } from "./point.js";

// A Range over the DOM consists of `start` and `end` Points.
export class Range {
  constructor(start, end) {
    this.start = start;
    this.end = end;

    Object.freeze(this);
  }

  static copyOf(range) {
    if (range) {
      return new Range(Point.copyOf(range.start), Point.copyOf(range.end));
    } else {
      return range;
    }
  }

  static from(start, end) {
    return new Range(start, end);
  }

  static at(point) {
    return new Range(point, point);
  }

  withStart(point) {
    return new Range(point, this.end);
  }

  withEnd(point) {
    return new Range(this.start, point);
  }

  isEmpty() {
    return this.start.container === this.end.container &&
      this.start.reference === this.end.reference;
  }

  toString(i = "") {
    const s = this.start.toString(i + "  ");
    const e = this.end.toString(i + "  ");
    return `${i}start:\n${s}${i}end:\n${e}`;
  }

  *generator() {
    if (this.start.container !== this.end.container) {
      throw new Error("Range end point containers do not match");
    }
    let current = this.start.reference;
    while (current && current !== this.end.reference) {
      yield current;
      current = current.nextSibling;
    }
  }

  equals(that) {
    return this.start.equals(that.start) && this.end.equals(that.end);
  }
}

// Custom matcher for use with Deno expect.extend.
export function toEqualRange(context, want) {
  const a = context.value.toString("  ");
  const b = want.toString("  ");
  if (context.value.equals(want)) {
    return { message: () => `Expected\n${a}to not equal\n${b}`, pass: true };
  } else {
    return { message: () => `Expected\n${a}to equal\n${b}`, pass: false };
  }
}
