// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Point } from "./point.js";
import { Range, toEqualRange } from "./range.js";

const parser = new DOMParser();

expect.extend({
  toEqualRange,
});

describe("Range", () => {
  const html = "<b><i>JAN</i><u>FEB</u></b>";
  let document;
  let i;
  let u;
  let a;
  let b;
  let c;

  beforeAll(() => {
    document = parser.parseFromString(html, "text/html");
    i = document.querySelector("i");
    u = document.querySelector("u");
    a = Point.of(document.querySelector("b"), i);
    b = Point.of(document.querySelector("b"), u);
    c = Point.of(document.querySelector("b"), null)
  });

  it("Builder at succeeds", () => {
    const range = Range.at("i").in(document);
    expect(range.start).toEqual(a);
    expect(range.end).toEqual(a);
  });

  it("Builder to succeeds", () => {
    const range = Range.at("i").to("u").in(document);
    expect(range.start).toEqual(a);
    expect(range.end).toEqual(b);
  });

  it("Builder toNext succeeds", () => {
    const range = Range.at("i").toNext().in(document);
    expect(range.start).toEqual(a);
    expect(range.end).toEqual(b);
  });

  it("Builder toEnd succeeds", () => {
    const range = Range.at("i").toEnd().in(document);
    expect(range.start).toEqual(a);
    expect(range.end).toEqual(c);
  });

  it("Builder atText succeeds with 0 arguments", () => {
    const range = Range.at("i").atText().in(document);
    expect(range.start).toEqual(Point.of(i.firstChild, 0));
    expect(range.end).toEqual(Point.of(i.firstChild, 0));
  });

  it("Builder atText succeeds with 1 arguments", () => {
    const range = Range.at("i").atText(1).in(document);
    expect(range.start).toEqual(Point.of(i.firstChild, 1));
    expect(range.end).toEqual(Point.of(i.firstChild, 1));
  });

  it("Builder atText succeeds with 2 arguments", () => {
    const range = Range.at("i").atText(1, 0).in(document);
    expect(range.start).toEqual(Point.of(i.firstChild, 1));
    expect(range.end).toEqual(Point.of(i.firstChild, 1));
  });

  it("Builder toText succeeds with 0 arguments", () => {
    const range = Range.at("i").atText().to("u").toText().in(document);
    expect(range.start).toEqual(Point.of(i.childNodes[0], 0));
    expect(range.end).toEqual(Point.of(u.childNodes[0], 0));
  });

  it("Builder toText succeeds with 1 arguments", () => {
    const range = Range.at("i").atText().to("u").toText(1).in(document);
    expect(range.start).toEqual(Point.of(i.childNodes[0], 0));
    expect(range.end).toEqual(Point.of(u.childNodes[0], 1));
  });

  it("Builder toText succeeds with 2 arguments", () => {
    const range = Range.at("i").atText().to("u").toText(1, 0).in(document);
    expect(range.start).toEqual(Point.of(i.childNodes[0], 0));
    expect(range.end).toEqual(Point.of(u.childNodes[0], 1));
  });

  it("Builder toText extends", () => {
    const range = Range.at("i").atText(1).toText(2).in(document);
    expect(range.start).toEqual(Point.of(i.childNodes[0], 1));
    expect(range.end).toEqual(Point.of(i.childNodes[0], 2));
  });

  it("Builder toNext throws length", () => {
    const builder = Range.at("u").toEnd().toNext();
    expect(() => builder.in(document)).toThrow(/has no sibling/);
  });

  it("Builder atText throws type", () => {
    const builder = Range.at("b").atText(0);
    expect(() => builder.in(document)).toThrow(/is not a Text/);
  });

  it("Builder toText throws type", () => {
    const builder = Range.at("b").toEnd().toText(0);
    expect(() => builder.in(document)).toThrow(/toText needs/);
  });

  it("from creates a Range from two Points", () => {
    expect(Range.of(a, b).start).toBe(a);
    expect(Range.of(a, b).end).toBe(b);
  });

  it("of creates a Range of one Point", () => {
    expect(Range.of(a).start).toBe(a);
    expect(Range.of(a).end).toBe(a);
  });

  it("over creates a Range over an Element", () => {
    expect(Range.over(i).start).toEqual(a);
    expect(Range.over(i).end).toEqual(b);
  });

  it("atElement creates a Range at an Element", () => {
    expect(Range.atElement(i).start).toEqual(a);
    expect(Range.atElement(i).end).toEqual(a);
  });

  it("copies", () => {
    expect(Range.of(a, b).copy().start).not.toBe(a);
    expect(Range.of(a, b).copy().start).toEqual(a);
    expect(Range.of(a, b).copy().end).not.toBe(b);
    expect(Range.of(a, b).copy().end).toEqual(b);
  });

  it("creates with start point", () => {
    expect(Range.of(b, c).withStart(a).start).toBe(a);
  });

  it("creates with end point", () => {
    expect(Range.of(a, c).withEnd(b).end).toBe(b);
  });

  it("tests empty", () => {
    expect(Range.of(a, a).isEmpty()).toBe(true);
    expect(Range.of(a, b).isEmpty()).toBe(false);
  });

  it("tests for coverage of all siblings", () => {
    expect(Range.of(a, a).isAllSiblings()).toBe(false);
    expect(Range.of(a, b).isAllSiblings()).toBe(false);
    expect(Range.of(b, b).isAllSiblings()).toBe(false);
    expect(Range.of(b, c).isAllSiblings()).toBe(false);
    expect(Range.of(a, c).isAllSiblings()).toBe(true);
  });

  it("tests in text", () => {
    expect(
      Range.at("i").atText(1).toText(2).in(document).isInText(),
    ).toBe(true);
  });

  it("tests not in text", () => {
    expect(Range.of(a, b).isInText()).toBe(false);
  });

  it("toString", () => {
    const got = Range.of(a, b).toString();
    expect(got).toContain("start:");
    expect(got).toContain(a.toString("  "));
    expect(got).toContain("end:");
    expect(got).toContain(b.toString("  "));
  });

  it("siblingNodes generates", () => {
    const got = Array.from(Range.of(a, c).siblingNodes());
    expect(got.length).toBe(2);
    expect(got[0].innerHTML).toBe("JAN");
    expect(got[1].innerHTML).toBe("FEB");
  });

  it("siblingNodes throws", () => {
    expect(() => Array.from(Range.of(document.body, a).siblingNodes()))
      .toThrow(/containers do not match/);
  });

  it("siblings generates", () => {
    const got = Array.from(Range.of(a, c).siblings());
    expect(got.length).toBe(2);
    expect(got[0].innerHTML).toBe("JAN");
    expect(got[1].innerHTML).toBe("FEB");
  });

  it("siblings throws", () => {
    expect(() => Array.from(Range.of(document.body, a).siblings()))
      .toThrow(/containers do not match/);
  });

  it("toEqualRange matches range", () => {
    expect(Range.of(a, b)).toEqualRange(Range.of(a, b));
    expect(Range.of(b, c)).toEqualRange(Range.of(b, c));
  });

  it("toEqualRange matches not range", () => {
    expect(Range.of(a, b)).not.toEqualRange(Range.of(b, b));
    expect(Range.of(a, b)).not.toEqualRange(Range.of(a, c));
  });

  it("toEqualRange reports no match", () => {
    const got = toEqualRange({ value: Range.of(a, b) }, Range.of(a, b));
    expect(got.message()).toContain("to not equal");
    expect(got.pass).toBe(true);
  });

  it("toEqualRange reports match", () => {
    const got = toEqualRange({ value: Range.of(a, b) }, Range.of(a, c));
    expect(got.message()).toContain("to equal");
    expect(got.pass).toBe(false);
  });
});
