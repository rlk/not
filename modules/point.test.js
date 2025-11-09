// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Point, toEqualPoint } from "./point.js";
import { nodeToString } from "./document.js";

const parser = new DOMParser();

expect.extend({
  toEqualPoint,
});

describe("Point", () => {
  const html = "<b><i>JAN</i><u>FEB</u></b>";
  let document;
  let b;
  let i;
  let u;
  let jan;
  let feb;

  beforeAll(() => {
    document = parser.parseFromString(html, "text/html");
    b = document.querySelector("b");
    i = document.querySelector("i");
    u = document.querySelector("u");
    jan = i.firstChild;
    feb = u.firstChild;
  });

  it("at creates a Point", () => {
    expect(Point.at(b, i).container).toBe(b);
    expect(Point.at(b, i).reference).toBe(i);
  });

  it("at throws", () => {
    expect(() => Point.at(0, 0)).toThrow(/must be Element or Text node/);
    expect(() => Point.at(b, 1)).toThrow(/must have Element reference/);
    expect(() => Point.at(jan, i)).toThrow(/must have number reference/);
  });

  it("atLeaf goes left", () => {
    expect(Point.atLeaf(i, jan)).toEqualPoint(Point.at(jan, 0));
  });

  it("atLeaf goes nowhere", () => {
    expect(Point.atLeaf(jan, 1)).toEqualPoint(Point.at(jan, 1));
  });

  it("atLeaf goes right", () => {
    expect(Point.atLeaf(i, null)).toEqualPoint(Point.at(jan, 3));
  });

  it("atLeaf traverses left", () => {
    expect(Point.atLeaf(b, i)).toEqualPoint(Point.at(jan, 0));
  });

  it("atLeaf traverses middle", () => {
    expect(Point.atLeaf(b, u)).toEqualPoint(Point.at(feb, 0));
  });

  it("atLeaf traverses right", () => {
    expect(Point.atLeaf(b, null)).toEqualPoint(Point.at(feb, 3));
  });

  it("fromContainerOffset creates an element Point", () => {
    expect(Point.fromContainerOffset(b, 0)).toEqual(Point.at(b, i));
    expect(Point.fromContainerOffset(b, 1)).toEqual(Point.at(b, u));
    expect(Point.fromContainerOffset(b, 2)).toEqual(Point.at(b, null));
  });

  it("fromContainerOffset creates a text Point", () => {
    expect(Point.fromContainerOffset(jan, 2)).toEqual(Point.at(jan, 2));
  });

  it("fromQuery creates a Point", () => {
    expect(Point.fromQuery(document, "b", "i")).toEqual(Point.at(b, i));
    expect(Point.fromQuery(document, "b", "u")).toEqual(Point.at(b, u));
  });

  it("fromQueryIndex creates a Point", () => {
    expect(Point.fromQueryIndex(document, "b", 0)).toEqual(Point.at(b, i));
    expect(Point.fromQueryIndex(document, "b", 1)).toEqual(Point.at(b, u));
  });

  it("fromQueryIndexOffset creates a Point", () => {
    expect(Point.fromQueryIndexOffset(document, "i", 0, 12))
      .toEqual(Point.at(jan, 12));
    expect(Point.fromQueryIndexOffset(document, "u", 0, 34))
      .toEqual(Point.at(feb, 34));
  });

  it("withContainer changes the container", () => {
    expect(Point.at(b, i).withContainer(u)).toEqual(Point.at(u, i));
  });

  it("withReference changes the reference", () => {
    expect(Point.at(b, i).withReference(u)).toEqual(Point.at(b, u));
  });

  it("toContainer returns the container", () => {
    expect(Point.at(b, i).toContainer()).toEqual(b);
  });

  it("toOffset returns the offset", () => {
    expect(Point.at(b, i).toOffset()).toEqual(0);
    expect(Point.at(b, u).toOffset()).toEqual(1);

    expect(Point.at(b, null).toOffset()).toEqual(2);

    expect(Point.at(jan, 0).toOffset()).toEqual(0);
    expect(Point.at(jan, 1).toOffset()).toEqual(1);
  });

  it("toString handles text node", () => {
    expect(Point.at(jan, 123).toString()).toContain(`container: JAN`);
    expect(Point.at(jan, 123).toString()).toContain(`reference: 123`);
  });

  it("toString handles element node", () => {
    expect(Point.at(b, i).toString()).toContain(`container: ${html}`);
    expect(Point.at(b, i).toString()).toContain(`reference: <i>JAN</i>`);
  });

  it("toString handles a last element node", () => {
    expect(Point.at(b, i).toString()).toContain(`container: ${html}`);
    expect(Point.at(b, null).toString()).toContain(`reference: null`);
  });

  it("toEqualPoint matches point", () => {
    expect(Point.at(b, i)).toEqualPoint(Point.at(b, i));
  });

  it("toEqualPoint matches not point", () => {
    expect(Point.at(b, i)).not.toEqualPoint(Point.at(b, u));
    expect(Point.at(b, i)).not.toEqualPoint(Point.at(u, i));
  });

  it("toEqualPoint reports no match", () => {
    const got = toEqualPoint({ value: Point.at(b, i) }, Point.at(b, i));
    expect(got.message()).toContain("to not equal");
    expect(got.pass).toBe(true);
  });

  it("toEqualPoint reports match", () => {
    const got = toEqualPoint({ value: Point.at(b, i) }, Point.at(b, u));
    expect(got.message()).toContain("to equal");
    expect(got.pass).toBe(false);
  });
});

describe("Point.next", () => {
  let document;

  beforeAll(() => {
    document = parser.parseFromString(
      "<A><B><E><H></H></E></B><C></C><D><F></F><G><I></I></G></D></A>",
      "text/html",
    );
  });

  it("traverses 1", () => {
    const first = Point.fromQuery(document, "body", "A")
    const points = Array.from(first.traverse());
    const names = points.map((p) => p.reference.nodeName).join("");
    expect(names).toBe("ABEHCDFGI");
  });

  it("traverses 2", () => {
    const first = Point.fromQuery(document, "A", "B")
    const points = Array.from(first.traverse());
    const names = points.map((p) => p.reference.nodeName).join("");
    expect(names).toBe("BEHCDFGI");
  });

  it("traverses 3", () => {
    const first = Point.fromQuery(document, "A", "C")
    const points = Array.from(first.traverse());
    const names = points.map((p) => p.reference.nodeName).join("");
    expect(names).toBe("CDFGI");
  });

  it("traverses 4", () => {
    const first = Point.fromQuery(document, "G", "I")
    const points = Array.from(first.traverse());
    const names = points.map((p) => p.reference.nodeName).join("");
    expect(names).toBe("I");
  });
});
