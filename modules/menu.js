// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { ALT, META, SHIFT } from "./bindings.js";

function menuOpen(menu, open) {
  if (open) {
    menu.classList.add("open");
    menu.querySelector(".menu-title").setAttribute("aria-expanded", "true");
  } else {
    menu.classList.remove("open");
    menu.querySelector(".menu-title").setAttribute("aria-expanded", "false");
  }
}

export function createMenu(document, text) {
  const menu = document.createElement("div");
  const title = document.createElement("button");
  const items = document.createElement("ul");

  menu.className = "menu";
  title.className = "menu-title";
  items.className = "menu-items";

  title.setAttribute("aria-haspopup", "listbox");
  title.setAttribute("aria-expanded", "false");
  items.setAttribute("role", "listbox");

  title.append(text);
  menu.append(title);
  menu.append(items);

  title.addEventListener("click", () => {
    menuOpen(menu, !menu.classList.contains("open"));
  });

  globalThis.addEventListener("click", (element) => {
    if (!menu.contains(element.target)) {
      menuOpen(menu, false);
    }
  });

  document.querySelector(".menu-bar")?.append(menu);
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

  item.className = "menu-item";
  item.setAttribute("role", "option");

  item.addEventListener("click", () => {
    menuOpen(menu, false);
    func();
  });

  menu.querySelector(".menu-items").append(item);
  return item;
}

export function addMenuRule(menu) {
  const rule = menu.ownerDocument.createElement("hr");

  menu.querySelector(".menu-items").append(rule);
}
