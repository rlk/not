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
    expect(data.spinnerElement).toBeDefined();
    expect(data.resultsElement).toBeDefined();
    expect(data.createElement).toBeDefined();
  });

  it("creates", () => {
    const title = "create";

    expect(storage.map.size).toBe(0);

    data.createElement.firstChild.textContent = title;
    data.handleEvent(keydownEvent({ key: "Enter", metaKey: true }));

    expect(storage.map.size).toBe(1);

    const got = storage.map.values().next().value;
    expect(got.blurb).toEqual(title);
  });

  it("searches", async () => {
    const note1 = Note.newEmpty("keyword");
    const note2 = Note.newEmpty("keyword keyword");

    storage.map.set(1, note1);
    storage.map.set(2, note2);

    data.searchElement.value = "keyword";
    data.handleEvent(keydownEvent({ key: "Enter" }));

    await new Promise((resolve) => setTimeout(resolve, 0));

    const got1 = data.resultsElement.children[0];
    const got2 = data.resultsElement.children[1];

    expect(got1.textContent).toEqual("keyword keyword");
    expect(got2.textContent).toEqual("keyword");
  });
});

function keydownEvent(entries) {
  return {
    type: "keydown",
    stopPropagation: () => {},
    preventDefault: () => {},
    ...entries,
  };
}

function event(entries) {
  return {
    ...entries,
    stopPropagation: () => {},
    preventDefault: () => {},
  };
}

class MockSelection {
  blur() {}
  focus() {}
  reset() {}
}

class MockEditor {
  purge() {}
}
