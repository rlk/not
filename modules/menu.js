// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { ALT, META, NONE, SHIFT } from "./bindings.js";

export function createMenu(document, text) {
  const menu = document.createElement("div");
  const title = document.createElement("button");
  const items = document.createElement("ul");

  menu.className = "menu"
  title.className = "menu-title";
  items.className = "menu-items";

  title.setAttribute("aria-haspopup", "listbox");
  title.setAttribute("aria-expanded", "false");
  items.setAttribute("role", "listbox");

  title.append(text);
  menu.append(title);
  menu.append(items);

  document.querySelector(".menu-bar").append(menu);
  return menu;
}

export function addMenuItem(menu, text, key, modifiers, func) {
  const item = menu.ownerDocument.createElement("li");

  const add = (text, style) => {
    const span = menu.ownerDocument.createElement("span");
    span.className = style;
    span.append(text);
    item.append(span);
  };

  add(text, "menu-text");

  if (modifiers & SHIFT) {
    add("⇧", "menu-key");
  }
  if (modifiers & ALT) {
    add("⌥", "menu-key");
  }
  if (modifiers & META) {
    add("⌘", "menu-key");
  }
  if (key) {
    add(key, "menu-key");
  }

  item.setAttribute("role", "option");

  menu.querySelector(".menu-items").append(item);
}

export function addMenuRule(menu) {
  const rule = menu.ownerDocument.createElement("hr");

  menu.querySelector(".menu-items").append(rule);
}

