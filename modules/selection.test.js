// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, beforeEach, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Selection } from "./selection.js";

describe("Selection", () => {
  const html = `
  <p contenteditable="plaintext-only">A</p>
  <p contenteditable="plaintext-only">B</p>
  <p contenteditable="plaintext-only">C</p>
  <p contenteditable="plaintext-only">D</p>
  `;
  let document;
  let a;
  let b;
  let c;
  let d;
  let selection;

  beforeAll(() => {
    document = new DOMParser().parseFromString(html, "text/html");
    a = document.querySelectorAll("p")[0];
    b = document.querySelectorAll("p")[1];
    c = document.querySelectorAll("p")[2];
    d = document.querySelectorAll("p")[3];
  });

  beforeEach(() => {
    selection = new Selection(document);
  });

  it("starts in block mode", () => {
    expect(selection.inBlockMode()).toBe(true);
  });

  it("starts with point undefined", () => {
    expect(selection.point).toBe(undefined);
  });

  it("handles up with point undefined", () => {
    selection.up(false);

    expect(selection.point).toEqual(a);
    expect(selection.editables().map((e) => e.classList.contains("point")))
      .toEqual([true, false, false, false]);
  });

  it("handles down with point undefined", () => {
    selection.down(false);

    expect(selection.point).toEqual(d);
    expect(selection.editables().map((e) => e.classList.contains("point")))
      .toEqual([false, false, false, true]);
  });

  it("moves down", () => {
    selection.up(false);
    selection.down(false);

    expect(selection.point).toEqual(b);
    expect(selection.editables().map((e) => e.classList.contains("point")))
      .toEqual([false, true, false, false]);
  });

  it("moves up", () => {
    selection.down(false);
    selection.up(false);

    expect(selection.point).toEqual(c);
    expect(selection.editables().map((e) => e.classList.contains("point")))
      .toEqual([false, false, true, false]);
  });
});
