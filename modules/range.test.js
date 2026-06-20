// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Point } from "./point.js";
import { Range, toEqualRange } from "./range.js";

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

describe("Range", () => {
  const html = "<b><i>JAN</i><u>FEB</u></b>";
  let document;
  let b;
  let i;
  let u;
  let jan;
  let feb;
  let x;
  let y;
  let z;

  beforeAll(() => {
    document = parseDocument(html, "text/html");
    b = document.querySelector("b");
    i = document.querySelector("i");
    u = document.querySelector("u");
    x = Point.of(i, b);
    y = Point.of(u, b);
    z = Point.of(null, b)
    jan = i.firstChild;
    feb = u.firstChild;
  });

  it("from creates a Range from two Points", () => {
    expect(Range.of(x, y).at).toBe(x);
    expect(Range.of(x, y).to).toBe(y);
  });

  it("copies", () => {
    expect(Range.of(x, y).copy().at).not.toBe(x);
    expect(Range.of(x, y).copy().at).toEqual(x);
    expect(Range.of(x, y).copy().to).not.toBe(y);
    expect(Range.of(x, y).copy().to).toEqual(y);
  });

  it("collapses", () => {
    expect(Range.of(x, y).collapse().at).toEqual(x);
    expect(Range.of(x, y).collapse().to).toEqual(x);
  });

  it("expands", () => {
    expect(Range.of(x, x).expand().at).toEqual(x);
    expect(Range.of(x, x).expand().to).toEqual(y);
    expect(Range.of(x, y).expand().at).toEqual(x);
    expect(Range.of(x, y).expand().to).toEqual(y);
  });

  it("transposes", () => {
    const r = Range.of(Point.of(0, jan), Point.of(3, jan));
    const s = Range.of(Point.of(0, feb), Point.of(3, feb));
    expect(r.transpose(feb)).toEqual(s);
  });

  it("of creates a Range of one Point", () => {
    expect(Range.of(x).at).toBe(x);
    expect(Range.of(x).to).toBe(x);
  });

  it("over creates a Range over an Element", () => {
    expect(Range.over(i).at).toEqual(x);
    expect(Range.over(i).to).toEqual(y);
  });

  it("at creates a Range at an Element", () => {
    expect(Range.at(i).at).toEqual(x);
    expect(Range.at(i).to).toEqual(x);
    expect(Range.at()).toBeUndefined();
  });

  it("maps the start", () => {
    expect(Range.mapAt(Range.at(i)).reference(e => e).at.reference).toBe(i);
    expect(Range.mapAt(Range.at(i)).container(e => e).at.reference).toBe(b);
    expect(Range.mapAt().reference(e => e)).toBeUndefined();
    expect(Range.mapAt().container(e => e)).toBeUndefined();
  });

  it("maps the end", () => {
    expect(Range.mapTo(Range.at(i)).reference(e => e).at.reference).toBe(i);
    expect(Range.mapTo(Range.at(i)).container(e => e).at.reference).toBe(b);
    expect(Range.mapTo().reference(e => e)).toBeUndefined();
    expect(Range.mapTo().container(e => e)).toBeUndefined();
  });

  it("creates with start point", () => {
    expect(Range.of(y, z).withAt(x).at).toBe(x);
  });

  it("creates with end point", () => {
    expect(Range.of(x, z).withTo(y).to).toBe(y);
  });

  it("tests empty", () => {
    expect(Range.of(x, x).isEmpty()).toBe(true);
    expect(Range.of(x, y).isEmpty()).toBe(false);
    expect(Range.of(x, z).isEmpty()).toBe(false);
  });

  it("tests single", () => {
    expect(Range.of(x, x).isSingle()).toBe(false);
    expect(Range.of(x, y).isSingle()).toBe(true);
    expect(Range.of(x, z).isSingle()).toBe(false);
  });

  it("tests for coverage of all siblings", () => {
    expect(Range.of(x, y).isAllSiblings()).toBe(false);
    expect(Range.of(x, y).isAllSiblings()).toBe(false);
    expect(Range.of(y, y).isAllSiblings()).toBe(false);
    expect(Range.of(y, z).isAllSiblings()).toBe(false);
    expect(Range.of(x, z).isAllSiblings()).toBe(true);
  });

  it("tests in text", () => {
    expect(
      Range.at("i").atText(1).toText(2).in(document).isInText(),
    ).toBe(true);
  });

  it("tests not in text", () => {
    expect(Range.of(x, y).isInText()).toBe(false);
  });

  it("tests equal", () => {
    expect(Range.of(x, y).isEqualTo(Range.of(x, y))).toBe(true);
    expect(Range.of(x, y).isEqualTo(Range.of(y, y))).toBe(false);
    expect(Range.of(x, y).isEqualTo(Range.of(x, x))).toBe(false);
  });

  it("toString", () => {
    const got = Range.of(x, y).toString();
    expect(got).toContain("at:");
    expect(got).toContain(x.toString("  "));
    expect(got).toContain("to:");
    expect(got).toContain(y.toString("  "));
  });

  it("siblingNodes generates", () => {
    const got = Array.from(Range.of(x, z).siblingNodes());
    expect(got.length).toBe(2);
    expect(got[0].innerHTML).toBe("JAN");
    expect(got[1].innerHTML).toBe("FEB");
  });

  it("siblingNodes throws", () => {
    expect(() => Array.from(Range.of(document.body, x).siblingNodes()))
      .toThrow(/containers do not match/);
  });

  it("siblings generates", () => {
    const got = Array.from(Range.of(x, z).siblings());
    expect(got.length).toBe(2);
    expect(got[0].innerHTML).toBe("JAN");
    expect(got[1].innerHTML).toBe("FEB");
  });

  it("siblings throws", () => {
    expect(() => Array.from(Range.of(document.body, x).siblings()))
      .toThrow(/containers do not match/);
  });

  it("Builder at succeeds", () => {
    const range = Range.at("i").in(document);
    expect(range.at).toEqual(x);
    expect(range.to).toEqual(x);
  });

  it("Builder to succeeds", () => {
    const range = Range.at("i").to("u").in(document);
    expect(range.at).toEqual(x);
    expect(range.to).toEqual(y);
  });

  it("Builder atNext succeeds", () => {
    const range = Range.at("i").atNext().in(document);
    expect(range.at).toEqual(y);
    expect(range.to).toEqual(y);
  });

  it("Builder toNext succeeds", () => {
    const range = Range.at("i").toNext().in(document);
    expect(range.at).toEqual(x);
    expect(range.to).toEqual(y);
  });

  it("Builder atEnd succeeds", () => {
    const range = Range.at("i").atEnd().in(document);
    expect(range.at).toEqual(z);
    expect(range.to).toEqual(z);
  });

  it("Builder toEnd succeeds", () => {
    const range = Range.at("i").toEnd().in(document);
    expect(range.at).toEqual(x);
    expect(range.to).toEqual(z);
  });

  it("Builder atText succeeds with 0 arguments", () => {
    const range = Range.at("i").atText().in(document);
    expect(range.at).toEqual(Point.of(0, i.firstChild));
    expect(range.to).toEqual(Point.of(0, i.firstChild));
  });

  it("Builder atText succeeds with 1 arguments", () => {
    const range = Range.at("i").atText(1).in(document);
    expect(range.at).toEqual(Point.of(1, i.firstChild));
    expect(range.to).toEqual(Point.of(1, i.firstChild));
  });

  it("Builder atText succeeds with 2 arguments", () => {
    const range = Range.at("i").atText(1, 0).in(document);
    expect(range.at).toEqual(Point.of(1, i.firstChild));
    expect(range.to).toEqual(Point.of(1, i.firstChild));
  });

  it("Builder toText succeeds with 0 arguments", () => {
    const range = Range.at("i").atText().to("u").toText().in(document);
    expect(range.at).toEqual(Point.of(0, i.childNodes[0]));
    expect(range.to).toEqual(Point.of(0, u.childNodes[0]));
  });

  it("Builder toText succeeds with 1 arguments", () => {
    const range = Range.at("i").atText().to("u").toText(1).in(document);
    expect(range.at).toEqual(Point.of(0, i.childNodes[0]));
    expect(range.to).toEqual(Point.of(1, u.childNodes[0]));
  });

  it("Builder toText succeeds with 2 arguments", () => {
    const range = Range.at("i").atText().to("u").toText(1, 0).in(document);
    expect(range.at).toEqual(Point.of(0, i.childNodes[0]));
    expect(range.to).toEqual(Point.of(1, u.childNodes[0]));
  });

  it("Builder toText extends", () => {
    const range = Range.at("i").atText(1).toText(2).in(document);
    expect(range.at).toEqual(Point.of(1, i.childNodes[0]));
    expect(range.to).toEqual(Point.of(2, i.childNodes[0]));
  });

  it("Builder at throws", () => {
    const builder = Range.at("xyzzy");
    expect(() => builder.in(document)).toThrow(/not found/);
  });

  it("Builder atNext throws length", () => {
    const builder = Range.at("u").atEnd().atNext();
    expect(() => builder.in(document)).toThrow(/with no sibling/);
  });

  it("Builder toNext throws length", () => {
    const builder = Range.at("u").toEnd().toNext();
    expect(() => builder.in(document)).toThrow(/with no sibling/);
  });

  it("Builder atText throws type", () => {
    const builder = Range.at("b").atText(0);
    expect(() => builder.in(document)).toThrow(/is not a Text/);
  });

  it("Builder toText throws type", () => {
    const builder = Range.at("b").toEnd().toText(0);
    expect(() => builder.in(document)).toThrow(/toText needs/);
  });

  it("toEqualRange matches range", () => {
    expect(Range.of(x, y)).toEqualRange(Range.of(x, y));
    expect(Range.of(y, z)).toEqualRange(Range.of(y, z));
  });

  it("toEqualRange matches not range", () => {
    expect(Range.of(x, y)).not.toEqualRange(Range.of(y, y));
    expect(Range.of(x, y)).not.toEqualRange(Range.of(x, z));
  });

  it("toEqualRange reports no match", () => {
    const got = toEqualRange({ value: Range.of(x, y) }, Range.of(x, y));
    expect(got.message()).toContain("to not equal");
    expect(got.pass).toBe(true);
  });

  it("toEqualRange reports match", () => {
    const got = toEqualRange({ value: Range.of(x, y) }, Range.of(x, z));
    expect(got.message()).toContain("to equal");
    expect(got.pass).toBe(false);
  });
});
