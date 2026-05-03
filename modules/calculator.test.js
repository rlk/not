// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { Calculator, Interocitor } from "./calculator.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";

setParser(new MockDOMParser());

describe("calculator", () => {
  let document;
  let calculator;

  const HTML = `
    <output id="a" data-expr="1+1">!</output>
    <output id="b" data-expr="2+2">!</output>
    <output id="c" data-expr="f(1">!</output>
  `;

  beforeEach(() => {
    document = parseDocument(HTML);
    calculator = new Calculator(document);
  });

  it("is testable", () => {
    expect(document).toBeDefined();
    expect(calculator).toBeDefined();
  });

  it("refreshes", () => {
    calculator.refresh();
    expect(document.getElementById("a").textContent).toEqual("2");
    expect(document.getElementById("b").textContent).toEqual("4");
    expect(document.getElementById("c").textContent).toEqual("?.?");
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

  it("defines pi", () => {
    expect(calculator.eval("pi")).toMatch(/3.14159.*/);
  });

  it("defines e", () => {
    expect(calculator.eval("e")).toMatch(/2.71828.*/);
  });

  it("assigns", () => {
    expect(calculator.eval("x = 1")).toEqual("1");
    expect(calculator.symbols.get("x")).toEqual(1);
  });

  it("remembers", () => {
    calculator.symbols.set("x", 7);
    expect(calculator.eval("x")).toEqual("7");
  });

  it("throws expression dangling perenthesis", () => {
    expect(() => calculator.eval("(1")).toThrow(/close an expression/);
  });

  it("throws function dangling perenthesis", () => {
    expect(() => calculator.eval("f(1")).toThrow(/close a function call/);
  });

  it("throws undefined function error", () => {
    expect(() => calculator.eval("xxx(0)")).toThrow(/Unknown function xxx/);
  });

  it("throws undefined identifier error", () => {
    expect(() => calculator.eval("xxx")).toThrow(/Unknown identifier xxx/);
  });

  it("throws number", () => {
    expect(() => calculator.eval("*")).toThrow(/Expected a number got/);
  });

  it("throws argument length error", () => {
    expect(() => calculator.eval("sin(0, 0)")).toThrow(/sin expects 1 got 2/);
  });
});

describe("interocitor", () => {
  let calculator;

  beforeEach(() => {
    calculator = new Interocitor();
  });

  it("is testable", () => {
    expect(calculator).toBeDefined();
  });

  it("handles literal", () => {
    expect(calculator.eval("1")).toEqual("1");
    expect(calculator.eval("2")).toEqual("2");
  });

  it("handles ternary", () => {
    expect(calculator.eval("1 ? 2 : 3")).toEqual("2");
    expect(calculator.eval("0 ? 2 : 3")).toEqual("3");
  });

  it("handles disjunction", () => {
    expect(calculator.eval("0 | 0")).toEqual("0");
    expect(calculator.eval("1 | 0")).toEqual("1");
    expect(calculator.eval("0 | 1")).toEqual("1");
    expect(calculator.eval("1 | 1")).toEqual("1");

    expect(calculator.eval("2 | 2")).toEqual("2");
    expect(calculator.eval("3 | 2")).toEqual("3");
    expect(calculator.eval("2 | 3")).toEqual("3");
    expect(calculator.eval("3 | 3")).toEqual("3");
  });

  it("handles exclusion", () => {
    expect(calculator.eval("0 ^ 0")).toEqual("0");
    expect(calculator.eval("1 ^ 0")).toEqual("1");
    expect(calculator.eval("0 ^ 1")).toEqual("1");
    expect(calculator.eval("1 ^ 1")).toEqual("0");

    expect(calculator.eval("2 ^ 2")).toEqual("0");
    expect(calculator.eval("3 ^ 2")).toEqual("1");
    expect(calculator.eval("2 ^ 3")).toEqual("1");
    expect(calculator.eval("3 ^ 3")).toEqual("0");
  });

  it("handles conjunction", () => {
    expect(calculator.eval("0 & 0")).toEqual("0");
    expect(calculator.eval("1 & 0")).toEqual("0");
    expect(calculator.eval("0 & 1")).toEqual("0");
    expect(calculator.eval("1 & 1")).toEqual("1");

    expect(calculator.eval("2 & 2")).toEqual("2");
    expect(calculator.eval("3 & 2")).toEqual("2");
    expect(calculator.eval("2 & 3")).toEqual("2");
    expect(calculator.eval("3 & 3")).toEqual("3");
  });

  it("handles equality", () => {
    expect(calculator.eval("1 == 2")).toEqual("0");
    expect(calculator.eval("2 == 2")).toEqual("1");

    expect(calculator.eval("1 != 2")).toEqual("1");
    expect(calculator.eval("2 != 2")).toEqual("0");
  });

  it("handles relation", () => {
    expect(calculator.eval("1 >= 1")).toEqual("1");
    expect(calculator.eval("1 >= 2")).toEqual("0");
    expect(calculator.eval("2 >= 1")).toEqual("1");

    expect(calculator.eval("1 <= 1")).toEqual("1");
    expect(calculator.eval("1 <= 2")).toEqual("1");
    expect(calculator.eval("2 <= 1")).toEqual("0");

    expect(calculator.eval("1 > 1")).toEqual("0");
    expect(calculator.eval("1 > 2")).toEqual("0");
    expect(calculator.eval("2 > 1")).toEqual("1");

    expect(calculator.eval("1 < 1")).toEqual("0");
    expect(calculator.eval("1 < 2")).toEqual("1");
    expect(calculator.eval("2 < 1")).toEqual("0");
  });

  it("handles addition", () => {
    expect(calculator.eval("1 + 2")).toEqual("3");
    expect(calculator.eval("2 - 1")).toEqual("1");
    expect(calculator.eval("1 - 2")).toEqual("-1");

    expect(calculator.eval("1 + 2 + 3")).toEqual("6");
    expect(calculator.eval("3 - 2 - 1")).toEqual("0");
  });

  it("handles multiplication", () => {
    expect(calculator.eval("2 * 3")).toEqual("6");
    expect(calculator.eval("4 / 2")).toEqual("2");
    expect(calculator.eval("1 / 2")).toEqual("0.5");

    expect(calculator.eval("2 * 3 * 4")).toEqual("24");
    expect(calculator.eval("8 / 2 / 2")).toEqual("2");
  });

  it("handles exponential", () => {
    expect(calculator.eval("2 ** 3")).toEqual("8");
    expect(calculator.eval("4 ** 0.5")).toEqual("2");
  });

  it("handles inversion", () => {
    expect(calculator.eval("- 2")).toEqual("-2");
    expect(calculator.eval("- -2")).toEqual("2");

    expect(calculator.eval("!0")).toEqual("1");
    expect(calculator.eval("!1")).toEqual("0");
    expect(calculator.eval("!!2")).toEqual("1");
  });

  it("handles grouping", () => {
    expect(calculator.eval("(2 + 2) * 2")).toEqual("8");
  });

  it("handles variables", () => {
    calculator.variables.set("x", 8);
    expect(calculator.eval("x")).toEqual("8");
  });

  it("handles assignment", () => {
    expect(calculator.eval("x = 6")).toEqual("6");
    expect(calculator.eval("2 * x")).toEqual("12");
    expect(calculator.eval("x = 7")).toEqual("7");
    expect(calculator.eval("2 * x")).toEqual("14");
  });

  it("handles sqrt", () => {
    expect(calculator.eval("sqrt(2)")).toMatch(/1.41421.*/);
  });

  it("handles hypot", () => {
    expect(calculator.eval("hypot(1, 1)")).toMatch(/1.41421.*/);
  });

  it("handles sin", () => {
    expect(calculator.eval("sin(0)")).toEqual("0");
  });

  it("handles cos", () => {
    expect(calculator.eval("cos(0)")).toEqual("1");
  });

  it("handles clamp", () => {
    expect(calculator.eval("clamp(0, 1, 5)")).toEqual("1");
  });

  it("defines pi", () => {
    expect(calculator.eval("pi")).toMatch(/3.14159.*/);
  });

  it("defines e", () => {
    expect(calculator.eval("e")).toMatch(/2.71828.*/);
  });

  it("throws invalid assignment", () => {
    expect(() => calculator.eval("1 = 2")).toThrow(/Invalid assignment/);
  });

  it("throws invalid ternary", () => {
    expect(() => calculator.eval("1 ? 2")).toThrow(/Ternary has/);
  });

  it("throws unexpected end", () => {
    expect(() => calculator.eval("1+")).toThrow(/Unexpected end/);
  });

  it("throws unbalanced expression perenthesis", () => {
    expect(() => calculator.eval("(1")).toThrow(/Unbalanced parentheses/);
  });

  it("throws unbalanced function perenthesis", () => {
    expect(() => calculator.eval("f(1")).toThrow(/Unbalanced parentheses/);
  });

  it("throws undefined function error", () => {
    expect(() => calculator.eval("xxx(0)")).toThrow(/Unknown function xxx/);
  });

  it("throws undefined symbol error", () => {
    expect(() => calculator.eval("xxx")).toThrow(/Unknown symbol xxx/);
  });

  it("throws unexpected token", () => {
    expect(() => calculator.eval("*")).toThrow(/Unexpected token \*/);
  });

  it("throws argument length mismatch", () => {
    expect(() => calculator.eval("sin(0, 0)")).toThrow(/sin wants 1.*got 2/);
  });
});
