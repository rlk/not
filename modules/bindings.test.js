// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { ALT, Bindings, META, NONE, SHIFT } from "./bindings.js";

describe("Bindings", () => {
  let bindings;

  beforeEach(() => {
    bindings = new Bindings();
  });

  it("setBlock binds block", () => {
    bindings.setBlock("a", NONE, () => "x");
    bindings.setBlock("b", NONE, () => "y");

    expect(bindings.getBlock("a", NONE)()).toBe("x");
    expect(bindings.getBlock("b", NONE)()).toBe("y");
    expect(bindings.getBlock("c", NONE)).toBe(undefined);
  });

  it("setInline binds inline", () => {
    bindings.setInline("a", NONE, () => "x");
    bindings.setInline("b", NONE, () => "y");

    expect(bindings.getInline("a", NONE)()).toBe("x");
    expect(bindings.getInline("b", NONE)()).toBe("y");
    expect(bindings.getInline("c", NONE)).toBe(undefined);
  });

  it("setAll binds inline and block", () => {
    bindings.setAll("a", NONE, () => "x");
    bindings.setAll("b", NONE, () => "y");

    expect(bindings.getBlock("a", NONE)()).toBe("x");
    expect(bindings.getBlock("b", NONE)()).toBe("y");
    expect(bindings.getInline("a", NONE)()).toBe("x");
    expect(bindings.getInline("b", NONE)()).toBe("y");
  });

  it("setBlock doesn't bind inline", () => {
    bindings.setBlock("a", NONE, () => "x");
    expect(bindings.getInline("a", NONE)).toBe(undefined);
  });

  it("setInline doesn't bind block", () => {
    bindings.setInline("a", NONE, () => "x");
    expect(bindings.getBlock("a", NONE)).toBe(undefined);
  });

  it("distinguishes modifiers", () => {
    bindings.setBlock("a", NONE, () => "none");
    bindings.setBlock("a", SHIFT, () => "S");
    bindings.setBlock("a", SHIFT + ALT, () => "SA");
    bindings.setBlock("a", SHIFT + META, () => "SM");
    bindings.setBlock("a", SHIFT + ALT + META, () => "SAM");
    bindings.setBlock("a", ALT, () => "A");
    bindings.setBlock("a", ALT + META, () => "AM");
    bindings.setBlock("a", META, () => "M");

    expect(bindings.getBlock("a", NONE)()).toBe("none");
    expect(bindings.getBlock("a", SHIFT)()).toBe("S");
    expect(bindings.getBlock("a", SHIFT + ALT)()).toBe("SA");
    expect(bindings.getBlock("a", SHIFT + META)()).toBe("SM");
    expect(bindings.getBlock("a", SHIFT + ALT + META)()).toBe("SAM");
    expect(bindings.getBlock("a", ALT)()).toBe("A");
    expect(bindings.getBlock("a", ALT + META)()).toBe("AM");
    expect(bindings.getBlock("a", META)()).toBe("M");
  });
});
