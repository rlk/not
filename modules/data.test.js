// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { DOMParser } from "@b-fuze/deno-dom";
import { Data } from "./data.js";
import { Note } from "./note.js";
import { MockStorage } from "./storage.mock.js";

describe("data", () => {
  const html = `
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
  let data;
  let document;
  let storage;
  let selection;
  let editor;

  Note.parser = new DOMParser();

  beforeEach(() => {
    document = new DOMParser().parseFromString(html, "text/html");
    storage = new MockStorage();
    selection = new MockSelection();
    editor = new MockEditor();
    data = new Data(document, storage, selection, editor);
  });

  it("initializes", () => {
    expect(data.searchElement).toBeDefined();
  });
});

class MockSelection {
  blur() {}
  focus() {}
  reset() {}
}

class MockEditor {
  purge() {}
}
