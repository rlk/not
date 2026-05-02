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
});
