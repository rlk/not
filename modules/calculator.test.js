// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { Calculator } from "./calculator.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";

setParser(new MockDOMParser());

describe("calculator", () => {
  let document;
  let calculator;

  const HTML = `
    <output data-expr="1+1">!</output>
    <output data-expr="2+2">!</output>
  `;

  beforeEach(() => {
    document = parseDocument(HTML);
    calculator = new Calculator();
  });

  it("is testable", () => {
    expect(document).toBeDefined();
    expect(calculator).toBeDefined();
  });

  it("adds", () => {
    expect(calculator.eval("3 + 2")).toEqual("5");
  });

  it("subtracts", () => {
    expect(calculator.eval("3 - 2")).toEqual("1");
  });

  it("multiplies", () => {
    expect(calculator.eval("3 * 2")).toEqual("6");
  });

  it("divides", () => {
    expect(calculator.eval("8 / 2")).toEqual("4");
  });

  it("negates", () => {
    expect(calculator.eval("- 2")).toEqual("-2");
  });

  it("associates", () => {
    expect(calculator.eval("(2 + 2) * 2")).toEqual("8");
  });

  it("calls sqrt", () => {
    expect(calculator.eval("sqrt(4)")).toEqual("2");
  });

  it("calls sin", () => {
    expect(calculator.eval("sin(0)")).toEqual("0");
  });

  it("calls cos", () => {
    expect(calculator.eval("cos(0)")).toEqual("1");
  });

  it("calls hypot", () => {
    expect(calculator.eval("hypot(1, 1)")).toMatch(/1.41421.*/);
  });
});
