// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { Bindings } from "./bindings.js";
import { Controller } from "./controller.js";
import { Data } from "./data.js";
import { Editor } from "./editor.js";
import { Note } from "./note.js";
import { Selection } from "./selection.js";
import { MockStorage } from "./storage.mock.js";
import { MockDOMParser } from "./document.mock.js";
import { normalize } from "./document.js";

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

const initHTML = `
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

function event(entries) {
  return {
    ...entries,
    stopPropagation: () => {},
    preventDefault: () => {},
  };
}

function setup() {
  localStorage.removeItem("notStorageLastKey");

  Note.parser = new MockDOMParser();

  const document = new MockDOMParser().parseFromString(initHTML, "text/html");
  const bindings = new Bindings();
  const storage = new MockStorage();
  const selection = new Selection(document);
  const editor = new Editor(document);
  const data = new Data(document, storage, selection, editor, (_) => true);

  return new Controller(document, bindings, selection, editor, data);
}

async function session(events) {
  const controller = setup();

  await flush();

  for (const event of events) {
    controller.handleEvent(event);
  }

  await flush();

  return normalize(controller.document.body, true).outerHTML;
}

describe("controller", () => {
  it("works", async () => {
    await expect(session([
      event({ type: "keydown", key: "ArrowDown" }),
      event({ type: "keydown", key: "Enter" }),
      event({ type: "beforeinput", inputType: "insertText", data: "alpha" }),
      event({ type: "keydown", key: "Enter" }),
    ])).resolves.toMatch(/<ul><li><p>alpha<.p><.li><.ul>/);
  });
});
