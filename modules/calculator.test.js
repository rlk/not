// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { Calculator } from "./calculator.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";

setParser(new MockDOMParser());

describe("calculator eval", () => {
  let calculator;

  beforeEach(() => {
    calculator = new Calculator();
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

  it("handles abs", () => {
    expect(calculator.eval("abs(-2)")).toEqual("2");
  });

  it("handles acos", () => {
    expect(calculator.eval("acos(0)")).toMatch(/1.57079/);
  });

  it("handles acosh", () => {
    expect(calculator.eval("acosh(2)")).toMatch(/1.31695/);
  });

  it("handles asin", () => {
    expect(calculator.eval("asin(1)")).toMatch(/1.57079/);
  });

  it("handles asinh", () => {
    expect(calculator.eval("asinh(2)")).toMatch(/1.44363/);
  });

  it("handles atan", () => {
    expect(calculator.eval("atan(1)")).toMatch(/0.78539/);
  });

  it("handles atan2", () => {
    expect(calculator.eval("atan2(1, 1)")).toMatch(/0.78539/);
  });

  it("handles atanh", () => {
    expect(calculator.eval("atanh(0.5)")).toMatch(/0.54930/);
  });

  it("handles cbrt", () => {
    expect(calculator.eval("cbrt(8)")).toEqual("2");
  });

  it("handles ceil", () => {
    expect(calculator.eval("ceil(2.9)")).toEqual("3");
    expect(calculator.eval("ceil(2.1)")).toEqual("3");
  });

  it("handles clamp", () => {
    expect(calculator.eval("clamp(0, 1, 5)")).toEqual("1");
  });

  it("handles cos", () => {
    expect(calculator.eval("cos(0.5)")).toMatch(/0.87758/);
  });

  it("handles cosh", () => {
    expect(calculator.eval("cosh(1)")).toMatch(/1.54308/);
  });

  it("handles exp", () => {
    expect(calculator.eval("exp(2)")).toMatch(/7.38905/);
  });

  it("handles floor", () => {
    expect(calculator.eval("floor(2.9)")).toEqual("2");
    expect(calculator.eval("floor(2.1)")).toEqual("2");
  });

  it("handles hypot", () => {
    expect(calculator.eval("hypot(1, 1)")).toMatch(/1.41421/);
  });

  it("handles log", () => {
    expect(calculator.eval("log(e)")).toEqual("1");
  });

  it("handles log2", () => {
    expect(calculator.eval("log2(2)")).toEqual("1");
  });

  it("handles log10", () => {
    expect(calculator.eval("log10(10)")).toEqual("1");
  });

  it("handles max", () => {
    expect(calculator.eval("max(1, 2)")).toEqual("2");
    expect(calculator.eval("max(1, 2, 3)")).toEqual("3");
  });

  it("handles min", () => {
    expect(calculator.eval("min(1, 2)")).toEqual("1");
    expect(calculator.eval("min(1, 2, 3)")).toEqual("1");
  });

  it("handles pow", () => {
    expect(calculator.eval("pow(2, 3)")).toEqual("8");
  });

  it("handles round", () => {
    expect(calculator.eval("round(1.9)")).toEqual("2");
    expect(calculator.eval("round(1.1)")).toEqual("1");
  });

  it("handles sign", () => {
    expect(calculator.eval("sign(2)")).toEqual("1");
    expect(calculator.eval("sign(0)")).toEqual("0");
    expect(calculator.eval("sign(-2)")).toEqual("-1");
  });

  it("handles sin", () => {
    expect(calculator.eval("sin(0.5)")).toMatch(/0.47942/);
  });

  it("handles sinh", () => {
    expect(calculator.eval("sinh(1)")).toMatch(/1.17520/);
  });

  it("handles sqrt", () => {
    expect(calculator.eval("sqrt(2)")).toMatch(/1.41421/);
  });

  it("handles tan", () => {
    expect(calculator.eval("tan(1)")).toMatch(/1.55740/);
  });

  it("handles tanh", () => {
    expect(calculator.eval("tanh(1)")).toMatch(/0.76159/);
  });

  it("handles trunc", () => {
    expect(calculator.eval("trunc(2.9)")).toEqual("2");
    expect(calculator.eval("trunc(2.1)")).toEqual("2");
  });

  it("defines pi", () => {
    expect(calculator.eval("pi")).toMatch(/3.14159/);
  });

  it("defines e", () => {
    expect(calculator.eval("e")).toMatch(/2.71828/);
  });

  it("formats fixed", () => {
    expect(calculator.eval("10 / 3 #f3")).toEqual("3.333");
    expect(calculator.eval("10 / 3 #f4")).toEqual("3.3333");
  });

  it("formats precision", () => {
    expect(calculator.eval("10 / 3 #p3")).toEqual("3.33");
    expect(calculator.eval("10 / 3 #p4")).toEqual("3.333");
  });

  it("formats exponential", () => {
    expect(calculator.eval("100 / 3 #e2")).toEqual("3.33e+1");
    expect(calculator.eval("1 / 300 #e2")).toEqual("3.33e-3");
    expect(calculator.eval("100 / 3 #e3")).toEqual("3.333e+1");
    expect(calculator.eval("1 / 300 #e3")).toEqual("3.333e-3");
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
    expect(() => calculator.eval("pow(0)")).toThrow(/pow wants =2.*got 1/);
    expect(() => calculator.eval("max(0)")).toThrow(/max wants >1.*got 1/);
  });
});

describe("calculator refresh", () => {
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

  it("works", () => {
    calculator.refresh();
    expect(document.getElementById("a").textContent).toEqual("2");
    expect(document.getElementById("b").textContent).toEqual("4");
    expect(document.getElementById("c").textContent).toEqual("?.?");
  });
});
