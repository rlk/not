// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Note } from "./modules/note.js";
import { Bindings } from "./modules/bindings.js";
import { Storage } from "./modules/storage.js";
import { Selection } from "./modules/selection.js";
import { Editor } from "./modules/editor.js";
import { Data } from "./modules/data.js";
import { Controller } from "./modules/controller.js";

Note.parser = new DOMParser();

const bindings = new Bindings();
const storage = new Storage();
const selection = new Selection(document);
const editor = new Editor(document);
const data = new Data(
  document,
  storage,
  selection,
  editor,
  (message) => globalThis.confirm(message),
);

globalThis.NOT = new Controller(document, bindings, selection, editor, data);

/////////////////////////////////////////////////////////////////////////////

const menus = document.querySelectorAll(".menu");

menus.forEach((menu) => {
  const trigger = menu.querySelector(".menu-title");
  const options = menu.querySelectorAll(".menu-item-list li");

  trigger.addEventListener("click", () => {
    menu.classList.toggle("open");
    trigger.setAttribute("aria-expanded", menu.classList.contains("open"));
  });

  options.forEach((option) => {
    option.addEventListener("click", () => {
      console.log(option.textContent);
      menu.classList.remove("open");
    });
  });

  globalThis.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) {
      menu.classList.remove("open");
    }
  });
});
