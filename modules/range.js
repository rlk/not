export class Range {
  constructor(start, end) {
    this.start = start;
    this.end = end;
  }

  static from(start, end) {
    return new Range(start, end);
  }

  toString(i = "") {
    return `${i}start:\n${this.start.toString(i + "  ")}` +
    `${i}end:\n${this.end.toString(i + "  ")}`;
  }

  equals(that) {
    return this.start.equals(that.start) && this.end.equals(that.end);
  }
}

export function toEqualRange(context, want) {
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
