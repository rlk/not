// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCall, assertSpyCalls, spy } from "@std/testing/mock";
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

function createEvent(entries) {
  return {
    ...entries,
    stopPropagation: () => {},
    preventDefault: () => {},
  };
}

function beforeinput(entries) {
  return createEvent({ type: "beforeinput", ...entries });
}

function keydown(entries) {
  return createEvent({ type: "keydown", ...entries });
}

function select(entries) {
  return createEvent({ type: "select", ...entries });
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

      beforeinput({ inputType: "insertText", data: "alpha" }),

      ...leave,
    ])).resolves.toMatch(/<ul><li><p>alpha<.p><.li><.ul>/);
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

  it("deletes a character backward", async () => {
    await expect(modifiedDocument([
      ...enterFirstItem,
      ...insertAlphaBravoCharlie,

      select({ detail: { start: 11, end: 11 } }),
      beforeinput({ inputType: "deleteContentBackward" }),

      ...leave,
    ])).resolves.toMatch(/<ul><li><p>alpha brav charlie<.p><.li><.ul>/);
  });

  it("deletes a character forward", async () => {
    await expect(modifiedDocument([
      ...enterFirstItem,
      ...insertAlphaBravoCharlie,

      select({ detail: { start: 6, end: 6 } }),
      beforeinput({ inputType: "deleteContentForward" }),

      ...leave,
    ])).resolves.toMatch(/<ul><li><p>alpha ravo charlie<.p><.li><.ul>/);
  });

});

describe("event handler", () => {
  let controller;

  beforeEach(() => {
    controller = setup();
  });

  it("stops dragover", () => {
    const event = createEvent({ type: "dragover", dataTransfer: {} });
    const preventDefaultSpy = spy(event, "preventDefault");

    controller.handleEvent(event);
    assertSpyCalls(preventDefaultSpy, 1);
  });

  it("stops drop", () => {
    const event = createEvent({ type: "drop", dataTransfer: {} });
    const preventDefaultSpy = spy(event, "preventDefault");

    controller.handleEvent(event);
    assertSpyCalls(preventDefaultSpy, 1);
  });

  it("sets blockMode with focus", () => {
    const target = controller.document.querySelector("p");
    const focusin = createEvent({ type: "focusin", target: target });
    const focusout = createEvent({ type: "focusout", target: target });

    expect(controller.blockMode).toBe(true);
    controller.handleEvent(focusin);
    expect(controller.blockMode).toBe(false);
    controller.handleEvent(focusout);
    expect(controller.blockMode).toBe(true);
  });
});

describe("function key binding", () => {
  it("selects data", () => {
    const controller = setup();
    using selectSpy = spy(controller.data, "select");

    controller.handleEvent(keydown({ key: "F1" }));
    assertSpyCall(selectSpy, 0, { args: [0] });

    controller.handleEvent(keydown({ key: "F2" }));
    assertSpyCall(selectSpy, 1, { args: [1] });

    controller.handleEvent(keydown({ key: "F3" }));
    assertSpyCall(selectSpy, 2, { args: [2] });

    controller.handleEvent(keydown({ key: "F4" }));
    assertSpyCall(selectSpy, 3, { args: [3] });

    controller.handleEvent(keydown({ key: "F5" }));
    assertSpyCall(selectSpy, 4, { args: [4] });

    controller.handleEvent(keydown({ key: "F6" }));
    assertSpyCall(selectSpy, 5, { args: [5] });

    controller.handleEvent(keydown({ key: "F7" }));
    assertSpyCall(selectSpy, 6, { args: [6] });

    controller.handleEvent(keydown({ key: "F8" }));
    assertSpyCall(selectSpy, 7, { args: [7] });

    controller.handleEvent(keydown({ key: "F9" }));
    assertSpyCall(selectSpy, 8, { args: [8] });
  });
});

