// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Point } from "./point.js";
import { Range, toEqualRange } from "./range.js";
import { MakeRange } from "./makerange.js";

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
    jan = i.firstChild;
    feb = u.firstChild;
  });

  it("Builder at succeeds", () => {
    const range = MakeRange.at("i").in(document);
    expect(range.atNode).toEqual(b);
    expect(range.atNext).toEqual(i);
    expect(range.toNode).toEqual(b);
    expect(range.toNext).toEqual(i);
  });

  it("Builder to succeeds", () => {
    const range = MakeRange.at("i").to("u").in(document);
    expect(range.atNode).toEqual(b);
    expect(range.atNext).toEqual(i);
    expect(range.toNode).toEqual(b);
    expect(range.toNext).toEqual(u);
  });

  it("Builder atNext succeeds", () => {
    const range = MakeRange.at("i").atNext().in(document);
    expect(range.atNode).toEqual(b);
    expect(range.atNext).toEqual(u);
    expect(range.toNode).toEqual(b);
    expect(range.toNext).toEqual(u);
  });

  it("Builder toNext succeeds", () => {
    const range = MakeRange.at("i").toNext().in(document);
    expect(range.atNode).toEqual(b);
    expect(range.atNext).toEqual(i);
    expect(range.toNode).toEqual(b);
    expect(range.toNext).toEqual(u);
  });

  it("Builder atEnd succeeds", () => {
    const range = MakeRange.at("i").atEnd().in(document);
    expect(range.atNode).toEqual(b);
    expect(range.atNext).toEqual(null);
    expect(range.toNode).toEqual(b);
    expect(range.toNext).toEqual(null);
  });

  it("Builder toEnd succeeds", () => {
    const range = MakeRange.at("i").toEnd().in(document);
    expect(range.atNode).toEqual(b);
    expect(range.atNext).toEqual(i);
    expect(range.toNode).toEqual(b);
    expect(range.toNext).toEqual(null);
  });

  it("Builder atText succeeds with 0 arguments", () => {
    const range = MakeRange.at("i").atText().in(document);
    expect(range.atNode).toEqual(jan);
    expect(range.atOffset).toEqual(0);
    expect(range.toNode).toEqual(jan);
    expect(range.toOffset).toEqual(0);
  });

  it("Builder atText succeeds with 1 arguments", () => {
    const range = MakeRange.at("i").atText(1).in(document);
    expect(range.atNode).toEqual(jan);
    expect(range.atOffset).toEqual(1);
    expect(range.toNode).toEqual(jan);
    expect(range.toOffset).toEqual(1);
  });

  it("Builder atText succeeds with 2 arguments", () => {
    const range = MakeRange.at("i").atText(1, 0).in(document);
    expect(range.atNode).toEqual(jan);
    expect(range.atOffset).toEqual(1);
    expect(range.toNode).toEqual(jan);
    expect(range.toOffset).toEqual(1);
  });

  it("Builder toText succeeds with 0 arguments", () => {
    const range = MakeRange.at("i").atText().to("u").toText().in(document);
    expect(range.atNode).toEqual(jan);
    expect(range.atOffset).toEqual(0);
    expect(range.toNode).toEqual(feb);
    expect(range.toOffset).toEqual(0);
  });

  it("Builder toText succeeds with 1 arguments", () => {
    const range = MakeRange.at("i").atText().to("u").toText(1).in(document);
    expect(range.atNode).toEqual(jan);
    expect(range.atOffset).toEqual(0);
    expect(range.toNode).toEqual(feb);
    expect(range.toOffset).toEqual(1);
  });

  it("Builder toText succeeds with 2 arguments", () => {
    const range = MakeRange.at("i").atText().to("u").toText(1, 0).in(document);
    expect(range.atNode).toEqual(jan);
    expect(range.atOffset).toEqual(0);
    expect(range.toNode).toEqual(feb);
    expect(range.toOffset).toEqual(1);
  });

  it("Builder toText extends", () => {
    const range = MakeRange.at("i").atText(1).toText(2).in(document);
    expect(range.atNode).toEqual(jan);
    expect(range.atOffset).toEqual(1);
    expect(range.toNode).toEqual(jan);
    expect(range.toOffset).toEqual(2);
  });

  it("Builder at throws", () => {
    const builder = MakeRange.at("xyzzy");
    expect(() => builder.in(document)).toThrow(/not found/);
  });

  it("Builder atNext throws length", () => {
    const builder = MakeRange.at("u").atEnd().atNext();
    expect(() => builder.in(document)).toThrow(/with no sibling/);
  });

  it("Builder toNext throws length", () => {
    const builder = MakeRange.at("u").toEnd().toNext();
    expect(() => builder.in(document)).toThrow(/with no sibling/);
  });

  it("Builder atText throws type", () => {
    const builder = MakeRange.at("b").atText(0);
    expect(() => builder.in(document)).toThrow(/is not a Text/);
  });

  it("Builder toText throws type", () => {
    const builder = MakeRange.at("b").toEnd().toText(0);
    expect(() => builder.in(document)).toThrow(/is not a Text/);
  });
});
