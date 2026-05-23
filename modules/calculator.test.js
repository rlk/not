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
    expect(calculator.eval("!0")).toEqual("1");
    expect(calculator.eval("!1")).toEqual("0");
    expect(calculator.eval("!!2")).toEqual("1");
  });

  it("handles negation", () => {
    expect(calculator.eval("-2")).toEqual("-2");
    expect(calculator.eval("- 2")).toEqual("-2");
    expect(calculator.eval("- -2")).toEqual("2");
  });

  it("handles grouping", () => {
    expect(calculator.eval("(2 + 2) * 2")).toEqual("8");
  });

  it("handles variables", () => {
    calculator.set("x", 8);
    expect(calculator.eval("x")).toEqual("8");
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

  it("handles avg", () => {
    expect(calculator.eval("avg(1, 2, 3)")).toEqual("2");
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

  it("handles sum", () => {
    expect(calculator.eval("sum(1, 2, 3)")).toEqual("6");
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

  it("formats based", () => {
    expect(calculator.eval("100 / 3 B10")).toEqual("33");
    expect(calculator.eval("100 / 3 B16")).toEqual("21");
    expect(calculator.eval("100 / 3 B2")).toEqual("100001");

    expect(calculator.eval("-100 / 3 B10")).toEqual("-33");
    expect(calculator.eval("-100 / 3 B16")).toEqual("-21");
    expect(calculator.eval("-100 / 3 B2")).toEqual("-100001");
  });

  it("formats exponential", () => {
    expect(calculator.eval("100 / 3 E2")).toEqual("3.33e+1");
    expect(calculator.eval("1 / 300 E2")).toEqual("3.33e-3");
    expect(calculator.eval("100 / 3 E3")).toEqual("3.333e+1");
    expect(calculator.eval("1 / 300 E3")).toEqual("3.333e-3");
  });

  it("formats fixed", () => {
    expect(calculator.eval("10 / 3 F3")).toEqual("3.333");
    expect(calculator.eval("10 / 3 F4")).toEqual("3.3333");
  });

  it("formats precision", () => {
    expect(calculator.eval("10 / 3 P3")).toEqual("3.33");
    expect(calculator.eval("10 / 3 P4")).toEqual("3.333");
  });

  it("formats unsigned", () => {
    expect(calculator.eval("100 / 3 U16"))
      .toEqual("00000021");
    expect(calculator.eval("100 / 3 U2"))
      .toEqual("00000000000000000000000000100001");

    expect(calculator.eval("-100 / 3 U16"))
      .toEqual("FFFFFFDF");
    expect(calculator.eval("-100 / 3 U2"))
      .toEqual("11111111111111111111111111011111");

    expect(calculator.eval("-1 U16"))
      .toEqual("FFFFFFFF");
    expect(calculator.eval("-1 U2"))
      .toEqual("11111111111111111111111111111111");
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

describe("calculator update", () => {
  let document;
  let calculator;
  let stale;
  let fresh;

  const setup = (HTML) => {
    document = parseDocument(HTML);
    calculator = new Calculator(document);
    stale = new Set();
    fresh = new Set();
  };

  it("makes IDs", () => {
    setup(``);
    calculator.id = 35767;
    expect(calculator.newId()).toBe("_RLJ");
    expect(calculator.newId()).toBe("_RLK");
    expect(calculator.newId()).toBe("_RLL");
  });

  it("works", () => {
    setup(`
      <main>
        <output data-expr="1+1"></output>
        <output data-expr="2+2"></output>
        <output data-expr="f(1"></output>
      </main>
    `);
    calculator.update(stale, fresh);

    const output0 = document.getElementById("_0");
    const output1 = document.getElementById("_1");
    const output2 = document.getElementById("_2");

    expect(output0.textContent).toEqual("2");
    expect(output1.textContent).toEqual("4");
    expect(output2.textContent).toEqual("?.?");

    expect(stale.has(output0)).toBe(true);
    expect(stale.has(output1)).toBe(true);
    expect(stale.has(output2)).toBe(true);

    expect(fresh.has(output0)).toBe(true);
    expect(fresh.has(output1)).toBe(true);
    expect(fresh.has(output2)).toBe(true);
  });

  it("works with reference", () => {
    setup(`
      <main>
        <output data-expr="x = 6"></output>
        <output data-expr="2 * x"></output>
      </main>
    `);
    calculator.update(stale, fresh);

    const output0 = document.getElementById("_0");
    const output1 = document.getElementById("_1");

    expect(output0.textContent).toEqual("6");
    expect(output1.textContent).toEqual("12");

    expect(output0.htmlFor.value).toEqual("");
    expect(output1.htmlFor.value).toEqual("_0");
  });

  describe("with deep reference", () => {
    let output0;
    let output1;
    let output2;

    beforeEach(() => {
      setup(`
        <main>
          <output data-expr="x = 6"></output>
          <output data-expr="y = 2 * x"></output>
          <output data-expr="x * y"></output>
        </main>
      `);
      calculator.update(new Set(), new Set());

      output0 = document.getElementById("_0");
      output1 = document.getElementById("_1");
      output2 = document.getElementById("_2");
    });

    it("initializes", () => {
      expect(output0.textContent).toEqual("6");
      expect(output1.textContent).toEqual("12");
      expect(output2.textContent).toEqual("72");

      expect(output0.htmlFor.value).toEqual("");
      expect(output1.htmlFor.value).toEqual("_0");
      expect(output2.htmlFor.value).toEqual("_0 _1");
    });

    it("updates nothing", () => {
      calculator.update(stale, fresh);

      expect(stale.size).toEqual(0);
      expect(fresh.size).toEqual(0);
    });

    it("updates one", () => {
      output2.dataset.expr = "2 * x * y";

      calculator.update(new Set([output2]), fresh);

      expect(output2.textContent).toEqual("144");

      expect(fresh.has(output0)).toBe(false);
      expect(fresh.has(output1)).toBe(false);
      expect(fresh.has(output2)).toBe(true);
    });

    it("updates two", () => {
      output1.dataset.expr = "y = 3 * x";

      calculator.update(new Set([output1]), fresh);

      expect(output1.textContent).toEqual("18");
      expect(output2.textContent).toEqual("108");

      expect(fresh.has(output0)).toBe(false);
      expect(fresh.has(output1)).toBe(true);
      expect(fresh.has(output2)).toBe(true);
    });

    it("updates three", () => {
      output0.dataset.expr = "x = 7";

      calculator.update(new Set([output0]), fresh);

      expect(output1.textContent).toEqual("14");
      expect(output2.textContent).toEqual("98");

      expect(fresh.has(output0)).toBe(true);
      expect(fresh.has(output1)).toBe(true);
      expect(fresh.has(output2)).toBe(true);
    });
  });

  describe("with cell reference", () => {
    let output0;
    let output1;
    let output2;
    let output3;
    let output4;
    let output5;
    let output6;
    let output7;
    let output8;

    beforeEach(() => {
      setup(`
        <main>
          <h2>Test</h2>
          <ol>
            <li>
              <p>A</p>
              <ol>
                <li><p><output data-expr="0">!</output></p></li>
                <li><p><output data-expr="1">!</output></p></li>
                <li><p><output data-expr="2">!</output></p></li>
              </ol>
            </li>
            <li>
              <p>B</p>
              <ol>
                <li><p><output data-expr="3">!</output></p></li>
                <li><p><output data-expr="4">!</output></p></li>
                <li><p><output data-expr="5">!</output></p></li>
              </ol>
            </li>
            <li>
              <p>C</p>
              <ol>
                <li><p><output data-expr="6">!</output></p></li>
                <li><p><output data-expr="7">!</output></p></li>
                <li><p><output data-expr="8">!</output></p></li>
              </ol>
            </li>
          </ol>
        </main>
      `);
      calculator.update(new Set(), new Set());

      output0 = document.getElementById("_0");
      output1 = document.getElementById("_1");
      output2 = document.getElementById("_2");
      output3 = document.getElementById("_3");
      output4 = document.getElementById("_4");
      output5 = document.getElementById("_5");
      output6 = document.getElementById("_6");
      output7 = document.getElementById("_7");
      output8 = document.getElementById("_8");
    });

    it("initializes", () => {
      expect(output0.textContent).toEqual("0");
      expect(output1.textContent).toEqual("1");
      expect(output2.textContent).toEqual("2");
      expect(output3.textContent).toEqual("3");
      expect(output4.textContent).toEqual("4");
      expect(output5.textContent).toEqual("5");
      expect(output6.textContent).toEqual("6");
      expect(output7.textContent).toEqual("7");
      expect(output8.textContent).toEqual("8");
      expect(output4.htmlFor.length).toBe(0);
    });

    it("looks NW", () => {
      output4.dataset.expr = "cell(-1, -1)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.textContent).toEqual("0");
      expect(output4.htmlFor.length).toBe(1);
      expect(output4.htmlFor.contains("_0")).toBe(true);
    });

    it("looks N", () => {
      output4.dataset.expr = "cell(0, -1)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.textContent).toEqual("1");
      expect(output4.htmlFor.length).toBe(1);
      expect(output4.htmlFor.contains("_1")).toBe(true);
    });

    it("looks NE", () => {
      output4.dataset.expr = "cell(1, -1)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.textContent).toEqual("2");
      expect(output4.htmlFor.length).toBe(1);
      expect(output4.htmlFor.contains("_2")).toBe(true);
    });

    it("looks W", () => {
      output4.dataset.expr = "cell(-1)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.textContent).toEqual("3");
      expect(output4.htmlFor.length).toBe(1);
      expect(output4.htmlFor.contains("_3")).toBe(true);
    });

    it("doesn't look at self", () => {
      output4.dataset.expr = "cell(0, 0)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/reference forward/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("doesn't look E", () => {
      output4.dataset.expr = "cell(1)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/reference forward/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("doesn't look SW", () => {
      output4.dataset.expr = "cell(-1, 1)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/reference forward/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("doesn't look S", () => {
      output4.dataset.expr = "cell(0, 1)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/reference forward/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("doesn't look SE", () => {
      output4.dataset.expr = "cell(1, 1)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/reference forward/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("doesn't look out of bounds NW", () => {
      output4.dataset.expr = "cell(-2, -2)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/out of bounds/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("doesn't look out of bounds N", () => {
      output4.dataset.expr = "cell(0, -2)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/out of bounds/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("doesn't look out of bounds NE", () => {
      output4.dataset.expr = "cell(2, -2)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/out of bounds/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("doesn't look out of bounds W", () => {
      output4.dataset.expr = "cell(-2)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.title).toMatch(/out of bounds/);
      expect(output4.htmlFor.length).toBe(0);
    });

    it("combines references", () => {
      output4.dataset.expr = "cell(0, -1) + cell(-1, 0)";
      calculator.update(new Set([output4]), fresh);
      expect(output4.textContent).toEqual("4");
      expect(output4.htmlFor.length).toBe(2);
      expect(output4.htmlFor.contains("_1")).toBe(true);
      expect(output4.htmlFor.contains("_3")).toBe(true);
    });

    it("handles a deleted reference", () => {
      output4.dataset.expr = "cell(-1, -1)";
      calculator.update(new Set([output4]), fresh);
      output0.remove();
      calculator.update();
      expect(output4.textContent).toEqual("?.?");
      expect(output4.htmlFor.length).toBe(0);
    });

    it("aggregates a row", () => {
      output5.dataset.expr = "sum(row())";
      calculator.update(new Set([output5]), fresh);
      expect(output5.textContent).toEqual("7");
      expect(output5.htmlFor.length).toBe(2);
      expect(output5.htmlFor.contains("_3")).toBe(true);
      expect(output5.htmlFor.contains("_4")).toBe(true);
    });

    it("aggregates a column", () => {
      output7.dataset.expr = "sum(col())";
      calculator.update(new Set([output7]), fresh);
      expect(output7.textContent).toEqual("5");
      expect(output7.htmlFor.length).toBe(2);
      expect(output7.htmlFor.contains("_1")).toBe(true);
      expect(output7.htmlFor.contains("_4")).toBe(true);
    });
});

  describe("with bad cell references", () => {
    let output;

    beforeEach(() => {
      setup(`
        <main>
          <h2>Test</h2>
          <ol>
            <li>
              <p>A</p>
              <ol>
                <li><p>!</p></li>
                <li><p>!</p></li>
              </ol>
            </li>
            <li>
              <p>B</p>
              <ol>
                <li><p>!</p></li>
                <li><p><output data-expr="4">!</output></p></li>
              </ol>
            </li>
          </ol>
        </main>
      `);
      calculator.update(new Set(), new Set());

      output = document.getElementById("_0");
    });

    it("doesn't use no-output sibling", () => {
      output.dataset.expr = "cell(-1)";
      calculator.update(new Set([output]), fresh);
      expect(output.title).toMatch(/no output/);
      expect(output.htmlFor.length).toBe(0);
    });

    it("doesn't use no-output cousin", () => {
      output.dataset.expr = "cell(0, -1)";
      calculator.update(new Set([output]), fresh);
      expect(output.title).toMatch(/no output/);
      expect(output.htmlFor.length).toBe(0);
    });
  });
});
