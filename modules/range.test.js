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
    a = Point.fromQuery(document, "b", "i");
    b = Point.fromQuery(document, "b", "u");
    c = Point.fromQuery(document, "b", null);
  });

  it("Builder at succeeds", () => {
    const range = Range.at("i").in(document);
    expect(range.start).toEqual(a);
    expect(range.end).toEqual(a)
  });

  it("Builder to succeeds", () => {
    const range = Range.at("i").to("u").in(document);
    expect(range.start).toEqual(a);
    expect(range.end).toEqual(b)
  });

  it("Builder atChild succeeds", () => {
    const range = Range.at("b").atChild(0).in(document);
    expect(range.start).toEqual(Point.at(i));
    expect(range.end).toEqual(Point.at(i));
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

  it("Builder atText succeeds with 2 arguments", () => { // TODO: better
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

  it("Builder toText succeeds with 2 arguments", () => { // TODO: better
    const range = Range.at("i").atText().to("u").toText(1, 0).in(document);
    expect(range.start).toEqual(Point.of(i.childNodes[0], 0));
    expect(range.end).toEqual(Point.of(u.childNodes[0], 1));
  });

  it("Builder atChild throws length", () => {
    const builder = Range.at("i").atChild(0);
    expect(() => builder.in(document)).toThrow(/does not have child 0/);
  });

  it("Builder atChild throws type", () => {
    const builder = Range.at("i").atText(0).atChild(0);
    expect(() => builder.in(document)).toThrow(/is not an Element/);
  });

  it("Builder toNext throws length", () => {
    const builder = Range.at("u").toEnd().toNext();
    expect(() => builder.in(document)).toThrow(/has no sibling/);
  });

  it("Builder atText throws type", () => {
    const builder = Range.at("b").atText(0);
    expect(() => builder.in(document)).toThrow(/is not a Text/);
  });

  // it("Builder toText throws type", () => {
  //   const builder = Range.at("b").toText(0);
  //   expect(() => builder.in(document)).toThrow(/is not a Text/);
  // });

  it("from creates a Range from two Points", () => {
    expect(Range.from(a, b).start).toBe(a);
    expect(Range.from(a, b).end).toBe(b);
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
    expect(Range.from(a, b).copy().start).not.toBe(a);
    expect(Range.from(a, b).copy().start).toEqual(a);
    expect(Range.from(a, b).copy().end).not.toBe(b);
    expect(Range.from(a, b).copy().end).toEqual(b);
  });

  it("creates with start point", () => {
    expect(Range.from(b, c).withStart(a).start).toBe(a);
  });

  it("creates with end point", () => {
    expect(Range.from(a, c).withEnd(b).end).toBe(b);
  });

  it("tests empty", () => {
    expect(Range.from(a, a).isEmpty()).toBe(true);
    expect(Range.from(a, b).isEmpty()).toBe(false);
  });

  it("tests for coverage of all siblings", () => {
    expect(Range.from(a, a).isAllSiblings()).toBe(false);
    expect(Range.from(a, b).isAllSiblings()).toBe(false);
    expect(Range.from(b, b).isAllSiblings()).toBe(false);
    expect(Range.from(b, c).isAllSiblings()).toBe(false);
    expect(Range.from(a, c).isAllSiblings()).toBe(true);
  });

  it("tests in text", () => {
    expect(Range.from(
      Point.fromQueryIndexOffset(document, "i", 0, 1),
      Point.fromQueryIndexOffset(document, "i", 0, 2),
    ).isInText()).toBe(true);
  });

  it("tests not in text", () => {
    expect(Range.from(a, b).isInText()).toBe(false);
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
