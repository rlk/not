// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCalls, spy } from "@std/testing/mock";
import { Data } from "./data.js";
import { MockDOMParser } from "./document.mock.js";
import { indexHTML } from "./index.html.js";
import { Note } from "./note.js";
import { MockStorage } from "./storage.mock.js";
import { Tools } from "./tools.js";

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("tools", () => {
  let document;
  let storage;
  let selection;
  let editor;
  let data;
  let tools;

  Note.parser = new MockDOMParser();

  beforeEach(async () => {
    localStorage.removeItem("notStorageLastKey");

    document = new MockDOMParser().parseFromString(indexHTML, "text/html");
    storage = new MockStorage();
    selection = new MockSelection();
    editor = new MockEditor();
    data = new Data(document, storage, selection, editor);
    tools = new Tools(document, storage, selection, editor, data);

    await flush();
  });

  it("initializes", () => {
    expect(tools.searchElement).toBeDefined();
    expect(tools.resultsElement).toBeDefined();
    expect(tools.createElement).toBeDefined();

    expect(storage.map.size).toBe(1);
    expect(Array.from(storage.map.values()).at(0).blurb).toEqual("Untitled");
  });

  it("creates new on keydown", async () => {
    expect(storage.map.size).toBe(1);

    tools.createElement.firstElementChild.textContent = "Created";
    tools.handleEvent(makeEvent("keydown", { key: "Enter", metaKey: true }));
    await flush();

    expect(storage.map.size).toBe(2);

    expect(Array.from(storage.map.values()).at(1).blurb).toEqual("Created");
    expect(document.querySelector("h1").textContent).toEqual("Created");
  });

  it("creates new on click", async () => {
    expect(storage.map.size).toBe(1);

    tools.createElement.firstElementChild.textContent = "Created";
    tools.handleEvent(makeEvent("click"));
    await flush();

    expect(storage.map.size).toBe(2);

    expect(Array.from(storage.map.values()).at(1).blurb).toEqual("Created");
    expect(document.querySelector("h1").textContent).toEqual("Created");
  });

  it("updates the new title", () => {
    tools.createElement.firstElementChild.textContent = "before";

    tools.handleEvent(makeEvent("input", { target: { value: "after" } }));

    expect(tools.createElement.firstElementChild.textContent).toBe("after");
  });

  it("stops selected events", () => {
    const assertStopCall = (event) => {
      const stopSpy = spy(event, "stopPropagation");
      tools.handleEvent(event);
      assertSpyCalls(stopSpy, 1);
    };

    assertStopCall(makeEvent("compositionstart"));
    assertStopCall(makeEvent("compositionend"));
    assertStopCall(makeEvent("beforeinput"));
    assertStopCall(makeEvent("focusout"));
    assertStopCall(makeEvent("focusin"));
    assertStopCall(makeEvent("cut"));
    assertStopCall(makeEvent("copy"));
    assertStopCall(makeEvent("paste"));
    assertStopCall(makeEvent("keydown", { key: "s", metaKey: true }));
  });

  it("focuses search and blurs selection", () => {
    using search = spy(tools.searchElement, "focus");
    using select = spy(selection, "blur");
    using create = spy(tools, "showCreate");

    tools.focus();

    assertSpyCalls(search, 1);
    assertSpyCalls(create, 1);
    assertSpyCalls(select, 1);
  });

  it("focuses selection and blurs search", () => {
    using search = spy(tools.searchElement, "blur");
    using select = spy(selection, "focus");
    using create = spy(tools, "hideCreate");

    tools.blur();

    assertSpyCalls(search, 1);
    assertSpyCalls(create, 1);
    assertSpyCalls(select, 1);
  });
});

function makeEvent(type, entries) {
  return {
    type: type,
    stopPropagation: () => {},
    preventDefault: () => {},
    ...entries,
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
