// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Point, toEqualPoint } from "./point.js";

setParser(new MockDOMParser());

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
    document = parseDocument(html);
    b = document.querySelector("b");
    i = document.querySelector("i");
    u = document.querySelector("u");
    jan = i.firstChild;
    feb = u.firstChild;
  });

  it("copies", () => {
    expect(Point.of(i, b).copy().container).toBe(b);
    expect(Point.of(i, b).copy().reference).toBe(i);
  });

  it("transposes", () => {
    expect(Point.of(0, jan).transpose(feb).container).toBe(feb);
    expect(Point.of(0, jan).transpose(feb).reference).toBe(0);
    expect(Point.of(4, jan).transpose(feb).container).toBe(feb);
    expect(Point.of(4, jan).transpose(feb).reference).toBe(3);
  });

  it("transpose throws", () => {
    expect(() => Point.of(i, b).transpose(feb)).toThrow(/a text container/);
    expect(() => Point.of(0, jan).transpose(b)).toThrow(/a text node/);
  });

  it("of creates a Point out of one node", () => {
    expect(Point.of(i).container).toBe(b);
    expect(Point.of(i).reference).toBe(i);
  });

  it("of creates a Point out of two nodes", () => {
    expect(Point.of(i, b).container).toBe(b);
    expect(Point.of(i, b).reference).toBe(i);
  });

  it("of throws", () => {
    expect(() => Point.of(0, 1)).toThrow(/container must be Element or Text/);
    expect(() => Point.of(1, b)).toThrow(/Element container.*must have Node/);
    expect(() => Point.of(i, jan)).toThrow(/Text container.*must have number/);
    expect(() => Point.of(feb, i)).toThrow(/Node reference.*must have parent/);
    expect(() => Point.of(1, 0)).toThrow(/Containerless.*must be Element/);
  });

  it("atLeaf goes left", () => {
    expect(Point.atLeaf(jan, i)).toEqualPoint(Point.of(0, jan));
  });

  it("atLeaf goes nowhere", () => {
    expect(Point.atLeaf(1, jan)).toEqualPoint(Point.of(1, jan));
  });

  it("atLeaf goes right", () => {
    expect(Point.atLeaf(null, i)).toEqualPoint(Point.of(3, jan));
  });

  it("atLeaf traverses left", () => {
    expect(Point.atLeaf(i, b)).toEqualPoint(Point.of(0, jan));
  });

  it("atLeaf traverses middle", () => {
    expect(Point.atLeaf(u, b)).toEqualPoint(Point.of(0, feb));
  });

  it("atLeaf traverses right", () => {
    expect(Point.atLeaf(null, b)).toEqualPoint(Point.of(3, feb));
  });

  it("fromContainerOffset creates an element Point", () => {
    expect(Point.fromContainerOffset(b, 0)).toEqual(Point.of(i, b));
    expect(Point.fromContainerOffset(b, 1)).toEqual(Point.of(u, b));
    expect(Point.fromContainerOffset(b, 2)).toEqual(Point.of(null, b));
  });

  it("fromContainerOffset creates a text Point", () => {
    expect(Point.fromContainerOffset(jan, 2)).toEqual(Point.of(2, jan));
  });

  it("withContainer changes the container", () => {
    expect(Point.of(1, jan).withContainer(feb)).toEqual(Point.of(1, feb));
  });

  it("withReference changes the reference", () => {
    expect(Point.of(1, jan).withReference(2)).toEqual(Point.of(2, jan));
  });

  it("toContainer returns the container", () => {
    expect(Point.of(i, b).toContainer()).toEqual(b);
  });

  it("toOffset returns the offset", () => {
    expect(Point.of(i, b).toOffset()).toEqual(0);
    expect(Point.of(u, b).toOffset()).toEqual(1);

    expect(Point.of(null, b).toOffset()).toEqual(2);

    expect(Point.of(0, jan).toOffset()).toEqual(0);
    expect(Point.of(1, jan).toOffset()).toEqual(1);
  });

  it("toElement returns the element", () => {
    expect(Point.of(i, b).toElement()).toEqual(i);
    expect(Point.of(u, b).toElement()).toEqual(u);

    expect(Point.of(null, b).toElement()).toEqual(b);

    expect(Point.of(0, jan).toElement()).toEqual(i);
    expect(Point.of(1, jan).toElement()).toEqual(i);
  });

  it("toChildrenIndex returns the index", () => {
    expect(Point.of(i, b).toChildrenIndex()).toEqual(0);
    expect(Point.of(u, b).toChildrenIndex()).toEqual(1);

    expect(Point.of(null, b).toChildrenIndex()).toBeUndefined();

    expect(Point.of(0, jan).toChildrenIndex()).toBeUndefined();
    expect(Point.of(1, jan).toChildrenIndex()).toBeUndefined();
  });

  it("isInTest returns in text", () => {
    expect(Point.atLeaf(i, b).isInText()).toBe(true);
  });

  it("isInTest returns not in text", () => {
    expect(Point.of(i, b).isInText()).toBe(false);
  });

  it("isEqualTo matches point", () => {
    expect(Point.of(i, b).isEqualTo(Point.of(i, b))).toBe(true);
    expect(Point.of(u, b).isEqualTo(Point.of(i, b))).toBe(false);
  });

  it("toString handles text node", () => {
    expect(Point.of(123, jan).toString()).toContain(`container: JAN`);
    expect(Point.of(123, jan).toString()).toContain(`reference: 123`);
  });

  it("toString handles element node", () => {
    expect(Point.of(i, b).toString()).toContain(`container: ${html}`);
    expect(Point.of(i, b).toString()).toContain(`reference: <i>JAN</i>`);
  });

  it("toString handles a last element node", () => {
    expect(Point.of(i, b).toString()).toContain(`container: ${html}`);
    expect(Point.of(null, b).toString()).toContain(`reference: null`);
  });

  it("toEqualPoint matches point", () => {
    expect(Point.of(i, b)).toEqualPoint(Point.of(i, b));
  });

  it("toEqualPoint matches not point", () => {
    expect(Point.of(i, b)).not.toEqualPoint(Point.of(u, b));
    expect(Point.of(0, jan)).not.toEqualPoint(Point.of(1, jan));
    expect(Point.of(0, jan)).not.toEqualPoint(Point.of(0, feb));
  });

  it("toEqualPoint reports no match", () => {
    const got = toEqualPoint({ value: Point.of(i, b) }, Point.of(i, b));
    expect(got.message()).toContain("to not equal");
    expect(got.pass).toBe(true);
  });

  it("toEqualPoint reports match", () => {
    const got = toEqualPoint({ value: Point.of(i, b) }, Point.of(u, b));
    expect(got.message()).toContain("to equal");
    expect(got.pass).toBe(false);
  });
});
