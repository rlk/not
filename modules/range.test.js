// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Point } from "./point.js";
import { Range, toEqualRange } from "./range.js";
import { nodeToString } from "./document.js";

const parser = new DOMParser();

expect.extend({
  toEqualRange,
});

describe("Range", () => {
  const html = "<b><i>JAN</i><u>FEB</u></b>";
  let document;
  let a;
  let b;
  let c;

  beforeAll(() => {
    document = parser.parseFromString(html, "text/html");
    a = Point.fromQuery(document, "b", "i");
    b = Point.fromQuery(document, "b", "u");
    c = Point.fromQuery(document, "b", null);
  });

  it("from creates a Range", () => {
    expect(Range.from(a, b).start).toBe(a);
    expect(Range.from(a, b).end).toBe(b);
  });

  it("at creates a Range", () => {
    expect(Range.of(a).start).toBe(a);
    expect(Range.of(a).end).toBe(a);
  });

  it("toString", () => {
    const got = Range.from(a, b).toString();
    expect(got).toContain("start:");
    expect(got).toContain(a.toString("  "));
    expect(got).toContain("end:");
    expect(got).toContain(b.toString("  "));
  });

  it("siblingNodes generates", () => {
    const got = Array.from(Range.from(a, c).siblingNodes());
    expect(got.length).toBe(2);
    expect(got[0].innerHTML).toBe("JAN");
    expect(got[1].innerHTML).toBe("FEB");
  });

  it("siblingNodes throws", () => {
    expect(() => Array.from(Range.from(document.body, a).siblingNodes()))
      .toThrow(/containers do not match/);
  });

  it("siblings generates", () => {
    const got = Array.from(Range.from(a, c).siblings());
    expect(got.length).toBe(2);
    expect(got[0].innerHTML).toBe("JAN");
    expect(got[1].innerHTML).toBe("FEB");
  });

  it("siblings throws", () => {
    expect(() => Array.from(Range.from(document.body, a).siblings()))
      .toThrow(/containers do not match/);
  });

  it("toEqualRange matches range", () => {
    expect(Range.from(a, b)).toEqualRange(Range.from(a, b));
    expect(Range.from(b, c)).toEqualRange(Range.from(b, c));
  });

  it("toEqualRange matches not range", () => {
    expect(Range.from(a, b)).not.toEqualRange(Range.from(b, b));
    expect(Range.from(a, b)).not.toEqualRange(Range.from(a, c));
  });

  it("toEqualRange reports no match", () => {
    const got = toEqualRange({ value: Range.from(a, b) }, Range.from(a, b));
    expect(got.message()).toContain("to not equal");
    expect(got.pass).toBe(true);
  });

  it("toEqualRange reports match", () => {
    const got = toEqualRange({ value: Range.from(a, b) }, Range.from(a, c));
    expect(got.message()).toContain("to equal");
    expect(got.pass).toBe(false);
  });
});
