// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { MockDocument, MockWindow } from "./document.mock.js";
import { addMenuItem, addMenuRule, createMenu } from "./menu.js";
import { ALT, META, SHIFT } from "./bindings.js";

describe("menu", () => {
  let scope;
  let document;
  let menubar;

  beforeEach(() => {
    scope = new MockWindow();
    document = new MockDocument();

    menubar = document.createElement("div");
    menubar.classList.add("menu-bar");
  });

  it("adds one menu", () => {
    createMenu(document, "Alpha", scope);

    expect(menubar.children.length).toBe(1);
  });

  it("adds two menus", () => {
    createMenu(document, "Alpha", scope);
    createMenu(document, "Omega", scope);

    expect(menubar.children.length).toBe(2);
  });

  it("opens", () => {
    const menu = createMenu(document, "Alpha", scope);
    const title = menu.querySelector(".menu-title");

    expect(menu.classList.contains("open")).toBe(false);
    title.getEventListener("click")();
    expect(menu.classList.contains("open")).toBe(true);
  });

  it("closes", () => {
    const menu = createMenu(document, "Alpha", scope);
    const title = menu.querySelector(".menu-title");

    title.getEventListener("click")();
    expect(menu.classList.contains("open")).toBe(true);
    scope.getEventListener("click")({ target: null });
    expect(menu.classList.contains("open")).toBe(false);
  });

  it("adds title", () => {
    const menu = createMenu(document, "Alpha", scope);
    const title = menu.querySelector(".menu-title");

    expect(title.contains("Alpha")).toBe(true);
  });

  it("adds item", () => {
    const menu = createMenu(document, "Alpha", scope);
    const items = menu.querySelector(".menu-items");

    expect(items.children.length).toBe(0);
    addMenuItem(menu, "Beta", "B", META, () => {});
    expect(items.children.length).toBe(1);
  });

  it("adds rule", () => {
    const menu = createMenu(document, "Alpha", scope);
    const items = menu.querySelector(".menu-items");

    expect(items.children.length).toBe(0);
    addMenuRule(menu);
    expect(items.children.length).toBe(1);
  });

  it("item shows text", () => {
    const menu = createMenu(document, "Alpha", scope);
    const item = addMenuItem(menu, "Beta", "B", META, () => {});
    const text = item.querySelector(".menu-text");

    expect(text.contains("Beta")).toBe(true);
  });

  it("item shows shift", () => {
    const menu = createMenu(document, "Alpha", scope);
    const item = addMenuItem(menu, "Beta", "B", SHIFT, () => {});
    const key = item.querySelector(".menu-key");

    expect(item.children.some((e) => e.contains("⇧"))).toEqual(true);
  });

  it("item shows alt", () => {
    const menu = createMenu(document, "Alpha", scope);
    const item = addMenuItem(menu, "Beta", "B", ALT, () => {});
    const key = item.querySelector(".menu-key");

    expect(item.children.some((e) => e.contains("⌥"))).toEqual(true);
  });

  it("item shows command", () => {
    const menu = createMenu(document, "Alpha", scope);
    const item = addMenuItem(menu, "Beta", "B", META, () => {});
    const key = item.querySelector(".menu-key");

    expect(item.children.some((e) => e.contains("⌘"))).toEqual(true);
  });

  it("item shows all modifiers", () => {
    const menu = createMenu(document, "Alpha", scope);
    const item = addMenuItem(menu, "Beta", "B", SHIFT + ALT + META, () => {});
    const key = item.querySelector(".menu-key");

    expect(item.children.some((e) => e.contains("⇧"))).toEqual(true);
    expect(item.children.some((e) => e.contains("⌥"))).toEqual(true);
    expect(item.children.some((e) => e.contains("⌘"))).toEqual(true);
  });

  it("item shows key", () => {
    const menu = createMenu(document, "Alpha", scope);
    const item = addMenuItem(menu, "Beta", "B", META, () => {});
    const key = item.querySelector(".menu-key");

    expect(item.children.some((e) => e.contains("B"))).toEqual(true);
  });

  it("item closes menu", () => {
    let called = false;

    const menu = createMenu(document, "Alpha", scope);
    const item = addMenuItem(menu, "Beta", "B", META, () => {
      called = true;
    });

    item.getEventListener("click")();

    expect(called).toBe(true);
    expect(menu.classList.contains("open")).toBe(false);
  });
});
