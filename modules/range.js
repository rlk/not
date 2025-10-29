export default class Range {
  constructor(start, end) {
    this.start = start;
    this.end = end;
  }

  static from(start, end) {
    return new Range(start, end);
  }

  toString() {
    return `start:\n${this.start.toString()}end:\n${this.end.toString()}`;
  }
}
