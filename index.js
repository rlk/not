// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Bindings } from "./modules/bindings.js";
import { Calculator } from "./modules/calculator.js";
import { Controller } from "./modules/controller.js";
import { Data } from "./modules/data.js";
import { setParser } from "./modules/document.js";
import { Editor } from "./modules/editor.js";
import { File } from "./modules/file.js";
import { Selection } from "./modules/selection.js";
import { Storage } from "./modules/storage.js";
import { Tools } from "./modules/tools.js";

setParser(new DOMParser());

function confirm(message) {
  return globalThis.confirm(message);
}

const bindings = new Bindings();
const storage = new Storage();
const data = await Data.init(document, storage, confirm);
const selection = new Selection(document);
const editor = new Editor(document);
const file = new File(document);
const calculator = new Calculator(document);
const tools = new Tools(document, storage, data, selection, editor, calculator);

globalThis.NOT = new Controller(
  document,
  bindings,
  selection,
  editor,
  file,
  data,
  calculator,
  tools,
);
