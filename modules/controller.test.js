// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { Bindings } from "./bindings.js";
import { Controller } from "./controller.js";
import { Data } from "./data.js";
import { Editor } from "./editor.js";
import { Note } from "./note.js";
import { Selection } from "./selection.js";
import { MockStorage } from "./storage.mock.js";

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

const initialHTML = `
  <body>
    <header>
      <search>
        <input id="search">
        <img id="spinner" src="favicon.svg">
      </search>
      <output>
        <ol id="create" hidden><li></li></ol>
        <ol id="results"></ol>
      </output>
    </header>
    <main>
      <article>
        <h1 contenteditable="plaintext-only">Title</h1>
        <ul>
          <li>
            <p contenteditable="plaintext-only">Text</p>
          </li>
        </ul>
      </article>
    </main>
  </body>
`;

describe("controller", () => {
  let document;
  let bindings;
  let storage;
  let selection;
  let editor;
  let data;
  let controller;

  Note.parser = new DOMParser();

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = new DOMParser().parseFromString(initialHTML, "text/html");
    bindings = new Bindings();
    storage = new MockStorage();
    selection = new Selection(document);
    editor = new Editor(document);
    data = new Data(document, storage, selection, editor, (_) => true);
    controller = new Controller(document, bindings, selection, editor, data);

    await flush();
  });

  it("works", () => {
    expect(controller.blockMode).toBe(true);
  });
});
