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
