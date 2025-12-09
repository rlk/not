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

  it("of creates a Point out of two nodes", () => {
    expect(Point.of(b, i).container).toBe(b);
    expect(Point.of(b, i).reference).toBe(i);
  });

  it("of throws", () => {
    expect(() => Point.of()).toThrow(/container must be given/);
    expect(() => Point.of(0, 0)).toThrow(/must be Element or Text node/);
    expect(() => Point.of(b, 1)).toThrow(/must have Element reference/);
    expect(() => Point.of(jan, i)).toThrow(/must have number reference/);
  });

  it("at creates a Point at a node", () => {
    expect(Point.at(i).container).toBe(b);
    expect(Point.at(i).reference).toBe(i);
  });

  it("copies", () => {
    expect(Point.of(b, i).copy().container).toBe(b);
    expect(Point.of(b, i).copy().reference).toBe(i);
  });

  it("atLeaf goes left", () => {
    expect(Point.atLeaf(i, jan)).toEqualPoint(Point.of(jan, 0));
  });

  it("atLeaf goes nowhere", () => {
    expect(Point.atLeaf(jan, 1)).toEqualPoint(Point.of(jan, 1));
  });

  it("atLeaf goes right", () => {
    expect(Point.atLeaf(i, null)).toEqualPoint(Point.of(jan, 3));
  });

  it("atLeaf traverses left", () => {
    expect(Point.atLeaf(b, i)).toEqualPoint(Point.of(jan, 0));
  });

  it("atLeaf traverses middle", () => {
    expect(Point.atLeaf(b, u)).toEqualPoint(Point.of(feb, 0));
  });

  it("atLeaf traverses right", () => {
    expect(Point.atLeaf(b, null)).toEqualPoint(Point.of(feb, 3));
  });

  it("fromContainerOffset creates an element Point", () => {
    expect(Point.fromContainerOffset(b, 0)).toEqual(Point.of(b, i));
    expect(Point.fromContainerOffset(b, 1)).toEqual(Point.of(b, u));
    expect(Point.fromContainerOffset(b, 2)).toEqual(Point.of(b, null));
  });

  it("fromContainerOffset creates a text Point", () => {
    expect(Point.fromContainerOffset(jan, 2)).toEqual(Point.of(jan, 2));
  });

  it("fromQuery creates a Point", () => {
    expect(Point.fromQuery(document, "b", "i")).toEqual(Point.of(b, i));
    expect(Point.fromQuery(document, "b", "u")).toEqual(Point.of(b, u));
  });

  it("fromQueryIndex creates a Point", () => {
    expect(Point.fromQueryIndex(document, "b", 0)).toEqual(Point.of(b, i));
    expect(Point.fromQueryIndex(document, "b", 1)).toEqual(Point.of(b, u));
  });

  it("fromQueryIndexOffset creates a Point", () => {
    expect(Point.fromQueryIndexOffset(document, "i", 0, 12))
      .toEqual(Point.of(jan, 12));
    expect(Point.fromQueryIndexOffset(document, "u", 0, 34))
      .toEqual(Point.of(feb, 34));
  });

  it("withContainer changes the container", () => {
    expect(Point.of(b, i).withContainer(u)).toEqual(Point.of(u, i));
  });

  it("withReference changes the reference", () => {
    expect(Point.of(b, i).withReference(u)).toEqual(Point.of(b, u));
  });

  it("toContainer returns the container", () => {
    expect(Point.of(b, i).toContainer()).toEqual(b);
  });

  it("toOffset returns the offset", () => {
    expect(Point.of(b, i).toOffset()).toEqual(0);
    expect(Point.of(b, u).toOffset()).toEqual(1);

    expect(Point.of(b, null).toOffset()).toEqual(2);

    expect(Point.of(jan, 0).toOffset()).toEqual(0);
    expect(Point.of(jan, 1).toOffset()).toEqual(1);
  });

  it("tests in text", () => {
    expect(Point.atLeaf(b, i).isInText()).toBe(true);
  });

  it("tests not in text", () => {
    expect(Point.of(b, i).isInText()).toBe(false);
  });

  it("toString handles text node", () => {
    expect(Point.of(jan, 123).toString()).toContain(`container: JAN`);
    expect(Point.of(jan, 123).toString()).toContain(`reference: 123`);
  });

  it("toString handles element node", () => {
    expect(Point.of(b, i).toString()).toContain(`container: ${html}`);
    expect(Point.of(b, i).toString()).toContain(`reference: <i>JAN</i>`);
  });

  it("toString handles a last element node", () => {
    expect(Point.of(b, i).toString()).toContain(`container: ${html}`);
    expect(Point.of(b, null).toString()).toContain(`reference: null`);
  });

  it("toEqualPoint matches point", () => {
    expect(Point.of(b, i)).toEqualPoint(Point.of(b, i));
  });

  it("toEqualPoint matches not point", () => {
    expect(Point.of(b, i)).not.toEqualPoint(Point.of(b, u));
    expect(Point.of(b, i)).not.toEqualPoint(Point.of(u, i));
  });

  it("toEqualPoint reports no match", () => {
    const got = toEqualPoint({ value: Point.of(b, i) }, Point.of(b, i));
    expect(got.message()).toContain("to not equal");
    expect(got.pass).toBe(true);
  });

  it("toEqualPoint reports match", () => {
    const got = toEqualPoint({ value: Point.of(b, i) }, Point.of(b, u));
    expect(got.message()).toContain("to equal");
    expect(got.pass).toBe(false);
  });
});
