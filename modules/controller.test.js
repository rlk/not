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

function beforeinput(entries) {
  return event({ type: "beforeinput", ...entries });
}

function keydown(entries) {
  return event({ type: "keydown", ...entries });
}

function select(entries) {
  return event({ type: "select", ...entries });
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

async function modifiedDocument(events) {
  const controller = setup();

  await flush();
  for (const event of events) {
    controller.handleEvent(event);
  }
  await flush();

  return normalize(controller.document.body, true).outerHTML;
}

const enterFirstItem = [
  keydown({ key: "ArrowDown" }),
  keydown({ key: "Enter" }),
];

const insertAlphaBravoCharlie = [
  beforeinput({ inputType: "insertText", data: "alpha bravo charlie" }),
];

const leave = [
  keydown({ key: "Enter" }),
];

describe("controller", () => {
  it("inserts text", async () => {
    await expect(modifiedDocument([
      ...enterFirstItem,
      ...insertAlphaBravoCharlie,
      ...leave,
    ])).resolves.toMatch(/<ul><li><p>alpha bravo charlie<.p><.li><.ul>/);
  });

  it("deletes a character", async () => {
    await expect(modifiedDocument([
      ...enterFirstItem,
      ...insertAlphaBravoCharlie,
      select({ detail: { start: 11, end: 11 } }),
      beforeinput({ inputType: "deleteContentBackward" }),
      ...leave,
    ])).resolves.toMatch(/<ul><li><p>alpha brav charlie<.p><.li><.ul>/);
  });

  it("deletes a selection", async () => {
    await expect(modifiedDocument([
      ...enterFirstItem,
      ...insertAlphaBravoCharlie,
      select({ detail: { start: 6, end: 12 } }),
      beforeinput({ inputType: "deleteContentBackward" }),
      ...leave,
    ])).resolves.toMatch(/<ul><li><p>alpha charlie<.p><.li><.ul>/);
  });
});
