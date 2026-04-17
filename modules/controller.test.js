// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCall, assertSpyCalls, spy } from "@std/testing/mock";
import { Bindings } from "./bindings.js";
import { Controller } from "./controller.js";
import { Data } from "./data.js";
import { MockDataTransfer } from "./datatransfer.mock.js";
import { normalize, parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Editor } from "./editor.js";
import { File } from "./file.js";
import { indexHTML } from "./index.html.js";
import { Metadata } from "./metadata.js";
import { Range, toEqualRange } from "./range.js";
import { Selection } from "./selection.js";
import { MockStorage } from "./storage.mock.js";
import { Tools } from "./tools.js";

expect.extend({
  toEqualRange,
});

function createEvent(entries) {
  return {
    ...entries,
    stopPropagation: () => {},
    preventDefault: () => {},
  };
}

function beforeinput(inputType, entries) {
  return createEvent({ type: "beforeinput", inputType: inputType, ...entries });
}

function click(target, entries) {
  return createEvent({ type: "click", target: target, ...entries });
}

function copy(clipboardData) {
  return createEvent({ type: "copy", clipboardData: clipboardData });
}

function cut(clipboardData) {
  return createEvent({ type: "cut", clipboardData: clipboardData });
}

function compositionstart() {
  return createEvent({ type: "compositionstart" });
}

function compositionupdate() {
  return createEvent({ type: "compositionupdate" });
}

function compositionend(data) {
  return createEvent({ type: "compositionend", data: data });
}

function keydown(key, entries) {
  return createEvent({ type: "keydown", key: key, ...entries });
}

function paste(clipboardData) {
  return createEvent({ type: "paste", clipboardData: clipboardData });
}

function pointercancel(target, entries) {
  return createEvent({ type: "pointercancel", target: target, ...entries });
}

function pointerdown(target, entries) {
  return createEvent({ type: "pointerdown", target: target, ...entries });
}

function pointermove(target, entries) {
  return createEvent({ type: "pointermove", target: target, ...entries });
}

function pointerup(target, entries) {
  return createEvent({ type: "pointerup", target: target, ...entries });
}

function select(start, end) {
  return createEvent({ type: "select", detail: { start: start, end: end } });
}

function selectionchange() {
  return createEvent({ type: "selectionchange" });
}

async function setup() {
  const focusElement = (element) => {
    controller.handleEvent({ type: "focusin", target: element });
    document.activeElement = element;
  };
  const blurElement = (element) => {
    controller.handleEvent({ type: "focusout", target: element });
    document.activeElement = document.body;
  };

  setParser(new MockDOMParser(focusElement, blurElement));

  const document = parseDocument(indexHTML);
  const bindings = new Bindings();
  const storage = new MockStorage();
  const selection = new Selection(document);
  const editor = new Editor(document, { bell: () => {} });
  const file = new File(document);
  const data = await Data.init(document, storage, (_) => true);
  const tools = new Tools(document, storage, selection, editor, data);

  const controller = new Controller(
    document,
    bindings,
    selection,
    editor,
    file,
    data,
    tools,
  );

  selection.refresh();

  return controller;
}

const dataTransfer = { getData: (_) => "data" };

describe("controller editing", () => {
  let document;
  let controller;
  let clipboardData;

  beforeEach(async () => {
    const focusElement = (element) => {
      controller.handleEvent({ type: "focusin", target: element });
      document.activeElement = element;
    };
    const blurElement = (element) => {
      controller.handleEvent({ type: "focusout", target: element });
      document.activeElement = document.body;
    };

    setParser(new MockDOMParser(focusElement, blurElement));

    document = parseDocument(indexHTML);

    const bindings = new Bindings();
    const storage = new MockStorage();
    const selection = new Selection(document);
    const editor = new Editor(document, { bell: () => {} });
    const file = new File(document);
    const data = await Data.init(document, storage, (_) => true);
    const tools = new Tools(document, storage, selection, editor, data);

    controller = new Controller(
      document,
      bindings,
      selection,
      editor,
      file,
      data,
      tools,
    );

    selection.refresh();
    clipboardData = new MockDataTransfer("<li><p>pasted</p></li>");
  });

  const handle = (event) => {
    return controller.handleEvent(event);
  };

  it("initializes", () => {
    expect(normalize(document.body).outerHTML).toMatch(
      /<article><h1>Untitled<.h1><ol><li><p><.p><.li><.ol><.article>/,
    );
  });

  it("inserts text", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha" }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha<.p><.li><.ol>/,
    );
  });

  it("inserts composition", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(compositionstart());
    await handle(compositionupdate());
    await handle(beforeinput("insertCompositionText", { data: "?" }));
    await handle(keydown("?"));
    await handle(compositionend("!"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha bravo charlie!<.p><.li><.ol>/,
    );
  });

  it("inserts replacement", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(beforeinput("insertReplacementText", { data: "data" }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha data charlie<.p><.li><.ol>/,
    );
  });

  it("inserts from paste data", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(beforeinput("insertFromPaste", { data: "data" }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha data charlie<.p><.li><.ol>/,
    );
  });

  it("inserts from paste dataTransfer", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(
      beforeinput("insertFromPaste", { dataTransfer: dataTransfer }),
    );
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha data charlie<.p><.li><.ol>/,
    );
  });

  it("deletes by cut", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 12));
    await handle(beforeinput("deleteByCut"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha charlie<.p><.li><.ol>/,
    );
  });

  it("deletes a selection", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 12));
    await handle(beforeinput("deleteContentBackward"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha charlie<.p><.li><.ol>/,
    );
  });

  it("deletes a character backward", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(11, 11));
    await handle(beforeinput("deleteContentBackward"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha brav charlie<.p><.li><.ol>/,
    );
  });

  it("deletes a word backward", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(11, 11));
    await handle(beforeinput("deleteWordBackward"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha\s\scharlie<.p><.li><.ol>/,
    );
  });

  it("deletes a line backward", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(11, 11));
    await handle(beforeinput("deleteHardLineBackward"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p> charlie<.p><.li><.ol>/,
    );
  });

  it("deletes a character forward", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 6));
    await handle(beforeinput("deleteContentForward"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha ravo charlie<.p><.li><.ol>/,
    );
  });

  it("deletes a word forward", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 6));
    await handle(beforeinput("deleteWordForward"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha\s\scharlie<.p><.li><.ol>/,
    );
  });

  it("deletes a line forward", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 6));
    await handle(beforeinput("deleteHardLineForward"));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <.p><.li><.ol>/,
    );
  });

  it("styles a", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown("k", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <a.*>bravo<.a> charlie<.p><.li><.ol>/,
    );
  });

  it("styles em", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown("h", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <em>bravo<.em> charlie<.p><.li><.ol>/,
    );
  });

  it("styles b", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown("b", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <b>bravo<.b> charlie<.p><.li><.ol>/,
    );
  });

  it("styles i", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown("i", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <i>bravo<.i> charlie<.p><.li><.ol>/,
    );
  });

  it("styles u", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown("u", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <u>bravo<.u> charlie<.p><.li><.ol>/,
    );
  });

  it("styles s", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown("-", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <s>bravo<.s> charlie<.p><.li><.ol>/,
    );
  });

  it("styles sub", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown(",", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <sub>bravo<.sub> charlie<.p><.li><.ol>/,
    );
  });

  it("styles sup", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown("'", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <sup>bravo<.sup> charlie<.p><.li><.ol>/,
    );
  });

  it("styles code", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
    await handle(select(6, 11));
    await handle(keydown(".", { metaKey: true }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha <code>bravo<.code> charlie<.p><.li><.ol>/,
    );
  });

  it("makes heading", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha" }));
    await handle(keydown("Enter"));
    await handle(keydown("1", { metaKey: true, shiftKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><h2>alpha<.h2><.li><.ol>/,
    );
  });

  it("makes paragraph", async () => {
    await handle(keydown("2", { metaKey: true, shiftKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<article><p>Untitled<.p>/,
    );
  });

  it("makes table", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("8", { metaKey: true, shiftKey: true }));
    await handle(keydown("6", { metaKey: true, shiftKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol class="table"><li><p><.p><.li><.ol>/,
    );
  });

  it("makes ordered list", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("8", { metaKey: true, shiftKey: true }));
    await handle(keydown("7", { metaKey: true, shiftKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol class="ordered"><li><p><.p><.li><.ol>/,
    );
  });

  it("makes unordered list", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("7", { metaKey: true, shiftKey: true }));
    await handle(keydown("8", { metaKey: true, shiftKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol class="unordered"><li><p><.p><.li><.ol>/,
    );
  });

  it("makes flat list", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("8", { metaKey: true, shiftKey: true }));
    await handle(keydown("0", { metaKey: true, shiftKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol class="flat"><li><p><.p><.li><.ol>/,
    );
  });

  it("makes table deep", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("8", { metaKey: true, shiftKey: true }));
    await handle(keydown("ﬂ", { metaKey: true, shiftKey: true, altKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol class="table"><li><p><.p><.li><.ol>/,
    );
  });

  it("makes ordered list deep", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("8", { metaKey: true, shiftKey: true }));
    await handle(keydown("‡", { metaKey: true, shiftKey: true, altKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol class="ordered"><li><p><.p><.li><.ol>/,
    );
  });

  it("makes unordered list deep", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("7", { metaKey: true, shiftKey: true }));
    await handle(keydown("°", { metaKey: true, shiftKey: true, altKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol class="unordered"><li><p><.p><.li><.ol>/,
    );
  });

  it("makes flat list deep", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("8", { metaKey: true, shiftKey: true }));
    await handle(keydown("‚", { metaKey: true, shiftKey: true, altKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol class="flat"><li><p><.p><.li><.ol>/,
    );
  });

  it("creates a sibling", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha" }));
    await handle(keydown("Enter"));
    await handle(keydown("Enter", { metaKey: true }));
    await handle(beforeinput("insertText", { data: "bravo" }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<li><p>alpha<.p><.li><li><p>bravo<.p><.li>/,
    );
  });

  it("creates a child", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha" }));
    await handle(keydown("Enter"));
    await handle(keydown("Enter", { altKey: true }));
    await handle(beforeinput("insertText", { data: "bravo" }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<li><p>alpha<.p><ol><li><p>bravo<.p><.li><.ol><.li><.ol>/,
    );
  });

  it("pastes", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("ArrowDown", { shiftKey: true }));
    await handle(paste(clipboardData));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>pasted<.p><.li><.ol>/,
    );
  });

  it("pastes a sibling", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("ArrowDown", { shiftKey: true }));
    await handle(paste(clipboardData));
    await handle(paste(clipboardData));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>pasted<.p><.li><li><p>pasted<.p><.li><.ol>/,
    );
  });
  /*
  it("pastes a child", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("ArrowDown", { shiftKey: true }));
      await handle(paste(clipboardData));

      await handle(keydown("Enter", { altKey: true, shiftKey: true }));
      await handle(paste(clipboardData));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>pasted<.p><ol><li><p>pasted<.p><.li><.ol><.li><.ol>/,
    );
  });
  */
  it("copies and pastes a block", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha" }));
    await handle(keydown("Enter"));
    await handle(keydown("Enter", { metaKey: true }));
    await handle(beforeinput("insertText", { data: "bravo" }));
    await handle(keydown("Enter"));
    await handle(keydown("ArrowUp"));
    await handle(keydown("ArrowUp", { shiftKey: true }));
    await handle(copy(clipboardData));
    await handle(keydown("ArrowDown"));
    await handle(keydown("ArrowDown"));
    await handle(paste(clipboardData));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha<.p><.li><li><p>bravo<.p><.li><li><p>alpha<.p><.li><.ol>/,
    );
  });

  it("cuts and pastes a block", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha" }));
    await handle(keydown("Enter"));
    await handle(keydown("Enter", { metaKey: true }));
    await handle(beforeinput("insertText", { data: "bravo" }));
    await handle(keydown("Enter"));
    await handle(keydown("ArrowUp"));
    await handle(keydown("ArrowUp", { shiftKey: true }));
    await handle(cut(clipboardData));
    await handle(keydown("ArrowDown"));
    await handle(paste(clipboardData));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>bravo<.p><.li><li><p>alpha<.p><.li><.ol>/,
    );
  });

  it("undoes a block command", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter", { metaKey: true }));
    await handle(keydown("Enter"));
    await handle(keydown("z", { metaKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p><.p><.li><.ol>/,
    );
  });

  it("redoes a block command", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter", { metaKey: true }));
    await handle(keydown("Enter"));
    await handle(keydown("z", { metaKey: true }));
    await handle(keydown("y", { metaKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p><.p><.li><li><p><.p><.li><.ol>/,
    );
  });

  it("undoes an inline command", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha" }));
    await handle(keydown("z", { metaKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p><.p><.li><.ol>/,
    );
  });

  it("redoes an inline command", async () => {
    await handle(keydown("ArrowDown"));
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "alpha" }));
    await handle(keydown("z", { metaKey: true }));
    await handle(keydown("y", { metaKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p>alpha<.p><.li><.ol>/,
    );
  });

  it("doesn't create a sibling of the root", async () => {
    await handle(keydown("Enter", { metaKey: true }));
    expect(normalize(document.body).outerHTML).toMatch(
      /<main><article><h1>.*<.h1><ol><li><p><.p><.li><.ol><.article><.main>/,
    );
  });

  it("renames the root", async () => {
    await handle(keydown("Enter"));
    await handle(beforeinput("insertText", { data: "Renamed" }));
    await handle(keydown("Enter"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<h1>Renamed<.h1>/,
    );
  });
  /*
  it("deletes the root", async () => {
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "Renamed" }));
      await handle(keydown("Enter"));
      await handle(keydown("Backspace"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<h1>Untitled<.h1>/,
    );
  });

  it("deletes a sibling", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { metaKey: true, shiftKey: true }));
      await handle(keydown("Backspace"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p><.p><.li><.ol>/,
    );
  });

  it("deletes a child", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { altKey: true, shiftKey: true }));
      await handle(keydown("Backspace"));
    expect(normalize(document.body).outerHTML).toMatch(
      /<ol><li><p><.p><.li><.ol>/,
    );
  });
  */
});

describe("controller event handling", () => {
  let controller;
  let target;
  let enterSpy;
  let leaveSpy;
  let focusSpy;
  let blurSpy;

  beforeEach(async () => {
    controller = await setup();

    const data = `
      <body>
        <main>
          <article>
            <h1>Title</h1>
            <ol>
              <li>
                <p>Here's a <a href="http://www.example.com">Link</a></p>
              </li>
            </ol>
          </article>
        </main>
      </body>
    `;

    const meta = await Metadata.of(data);
    await controller.data.storage.put(meta, data)
      .then((key) => controller.data.load(key));

    enterSpy = spy(controller.selection, "enterEditable");
    leaveSpy = spy(controller.selection, "leaveEditable");

    target = controller.document.querySelector("h1");
    focusSpy = spy(target, "focus");
    blurSpy = spy(target, "blur");
  });

  it("starts in block mode", () => {
    expect(controller.mode).toBe(true);
  });

  it("enters inline mode", () => {
    controller.handleEvent(keydown("Enter"));

    expect(controller.mode).toBe(false);
    assertSpyCalls(focusSpy, 1);
  });

  it("sets block mode with focus", () => {
    const focusin = createEvent({ type: "focusin", target: target });
    const focusout = createEvent({ type: "focusout", target: target });

    controller.handleEvent(focusin);
    expect(controller.mode).toBe(false);
    assertSpyCalls(enterSpy, 1);
    assertSpyCalls(focusSpy, 0);

    controller.handleEvent(focusout);
    expect(controller.mode).toBe(true);
    assertSpyCalls(leaveSpy, 1);
    assertSpyCalls(blurSpy, 0);
  });

  it("returns to block mode on Enter", () => {
    controller.handleEvent(keydown("Enter"));
    controller.handleEvent(keydown("Enter"));

    expect(controller.mode).toBe(true);
    expect(controller.selection.getBlockRange().isEmpty()).toBe(true);
    assertSpyCalls(focusSpy, 1);
    assertSpyCalls(blurSpy, 1);
  });

  it("returns to block mode on Escape", () => {
    controller.handleEvent(keydown("Enter"));
    controller.handleEvent(keydown("Escape"));

    expect(controller.mode).toBe(true);
    expect(controller.selection.getBlockRange().isEmpty()).toBe(true);
    assertSpyCalls(focusSpy, 1);
    assertSpyCalls(blurSpy, 1);
  });

  it("centers the view", () => {
    using centerSpy = spy(controller.selection, "center");

    controller.handleEvent(keydown(" "));
    assertSpyCalls(centerSpy, 1);
  });

  it("can thunk a binding", () => {
    using centerSpy = spy(controller.selection, "center");

    controller.thunkBinding(" ", 0)();

    assertSpyCalls(centerSpy, 1);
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

  it("ignores ⌥Z", () => {
    const event = keydown("z", { altKey: true });
    const preventDefaultSpy = spy(event, "preventDefault");

    controller.handleEvent(event);
    assertSpyCalls(preventDefaultSpy, 0);
  });

  it("ignores ⌥Y", () => {
    const event = keydown("y", { altKey: true });
    const preventDefaultSpy = spy(event, "preventDefault");

    controller.handleEvent(event);
    assertSpyCalls(preventDefaultSpy, 0);
  });

  it("preserves inline mode on menu title click", () => {
    const target = controller.document.querySelector(".menu-title");
    const event = createEvent({ type: "mousedown", target: target });
    using preventDefaultSpy = spy(event, "preventDefault");

    controller.handleEvent(event);

    assertSpyCalls(preventDefaultSpy, 1);
  });

  it("preserves inline mode on menu item click", () => {
    const target = controller.document.querySelector(".menu-item");
    const event = createEvent({ type: "mousedown", target: target });
    using preventDefaultSpy = spy(event, "preventDefault");

    controller.handleEvent(event);

    assertSpyCalls(preventDefaultSpy, 1);
  });

  it("preserves selection on inline create child", () => {
    controller.handleEvent(keydown("ArrowDown"));
    controller.handleEvent(keydown("Enter"));

    const range = Range.at("[contenteditable]")
      .atText(0).toText(1).in(controller.document);

    controller.selection.setInlineRange(range);
    controller.handleEvent(keydown("Enter", { altKey: true, shiftKey: true }));

    expect(controller.mode).toBe(false);
    expect(controller.selection.getInlineRange()).toEqualRange(range);
  });

  it("preserves selection on inline create sibling", () => {
    controller.handleEvent(keydown("ArrowDown"));
    controller.handleEvent(keydown("Enter"));

    const range = Range.at("[contenteditable]")
      .atText(0).toText(1).in(controller.document);

    controller.selection.setInlineRange(range);
    controller.handleEvent(keydown("Enter", { metaKey: true, shiftKey: true }));

    expect(controller.mode).toBe(false);
    expect(controller.selection.getInlineRange()).toEqualRange(range);
  });

  it("clicks on a tag first", () => {
    const target = controller.document.querySelector("P > A");

    controller.handleEvent(click(target));

    expect(controller.mode).toBe(true);
  });

  it("clicks once for editable and twice for inline", () => {
    const target = controller.document.querySelector("P");

    controller.handleEvent(click(target));
    expect(target.classList.contains("editable")).toBe(true);

    controller.handleEvent(click(target));
    expect(controller.mode).toBe(false);
  });

  it("hides attribute editor with no inline selection", () => {
    using hideSpy = spy(controller.tools.attribute, "hideEditor");
    const target = controller.document.querySelector("ARTICLE");

    controller.selection.selectBlock(target);
    controller.handleEvent(selectionchange());

    assertSpyCalls(hideSpy, 1);
  });

  it("hides attribute editor in block", () => {
    using hideSpy = spy(controller.tools.attribute, "hideEditor");
    const range = Range.at("P").atText(0).toText(1).in(controller.document);

    controller.selection.setInlineRange(range);
    controller.handleEvent(selectionchange());

    assertSpyCalls(hideSpy, 1);
  });

  it("shows attribute editor in inline mode in anchor", () => {
    using showSpy = spy(controller.tools.attribute, "showEditor");
    const range = Range.at("P > A").atText(0).toText(1).in(controller.document);

    controller.handleEvent(keydown("ArrowDown"));
    controller.handleEvent(keydown("Enter"));
    controller.selection.setInlineRange(range);
    controller.handleEvent(selectionchange());

    assertSpyCalls(showSpy, 1);
  });

  it("hides attribute editor in inline mode in non-anchor", () => {
    using hideSpy = spy(controller.tools.attribute, "hideEditor");
    const range = Range.at("P").atText(0).toText(1).in(controller.document);

    controller.handleEvent(keydown("ArrowDown"));
    controller.handleEvent(keydown("Enter"));
    controller.selection.setInlineRange(range);
    controller.handleEvent(selectionchange());

    assertSpyCalls(hideSpy, 1);
  });
});

describe("controller cursor", () => {
  let controller;

  let moveUpSpy;
  let moveDownSpy;
  let moveLeftSpy;
  let moveRightSpy;

  let movePreviousSpy;
  let moveNextSpy;
  let moveFirstSpy;
  let moveLastSpy;

  let extendPreviousSpy;
  let extendNextSpy;
  let extendFirstSpy;
  let extendLastSpy;

  let editUpSpy;
  let editDownSpy;
  let editPreviousSpy;
  let editNextSpy;

  beforeEach(async () => {
    controller = await setup();
    const data = `
      <body>
        <main>
          <article>
            <h1>Title</h1>
            <ol>
              <li>
                <p>alpha</p>
                <ol>
                  <li><p>alpha alpha</p></li>
                  <li><p>alpha bravo</p></li>
                  <li><p>alpha charlie</p></li>
                </ol>
              </li>
              <li>
                <p>bravo</p>
                <ol>
                  <li><p>bravo alpha</p></li>
                  <li><p>bravo bravo</p></li>
                  <li><p>bravo charlie</p></li>
                </ol>
              </li>
            </ol>
          </article>
        </main>
      </body>
    `;

    const meta = await Metadata.of(data);
    await controller.data.storage.put(meta, data)
      .then((key) => controller.data.load(key));

    const selection = controller.selection;

    selection.setBlockRange(
      Range.at("ol > li > ol > li").in(controller.document),
    );

    moveUpSpy = spy(selection, "moveUp");
    moveDownSpy = spy(selection, "moveDown");
    moveLeftSpy = spy(selection, "moveLeft");
    moveRightSpy = spy(selection, "moveRight");

    movePreviousSpy = spy(selection, "movePrevious");
    moveNextSpy = spy(selection, "moveNext");
    moveFirstSpy = spy(selection, "moveFirst");
    moveLastSpy = spy(selection, "moveLast");

    extendPreviousSpy = spy(selection, "extendPrevious");
    extendNextSpy = spy(selection, "extendNext");
    extendFirstSpy = spy(selection, "extendFirst");
    extendLastSpy = spy(selection, "extendLast");

    editUpSpy = spy(controller.editor, "moveUp");
    editDownSpy = spy(controller.editor, "moveDown");
    editPreviousSpy = spy(controller.editor, "movePrevious");
    editNextSpy = spy(controller.editor, "moveNext");
  });

  it("moves selection up", () => {
    controller.handleEvent(keydown("ArrowUp"));
    assertSpyCalls(moveUpSpy, 1);
  });

  it("moves selection down", () => {
    controller.handleEvent(keydown("ArrowDown"));
    assertSpyCalls(moveDownSpy, 1);
  });

  it("moves selection left", () => {
    controller.handleEvent(keydown("ArrowLeft"));
    assertSpyCalls(moveLeftSpy, 1);
  });

  it("moves selection right", () => {
    controller.handleEvent(keydown("ArrowRight"));
    assertSpyCalls(moveRightSpy, 1);
  });

  it("moves selection to previous", () => {
    controller.handleEvent(keydown("PageUp"));
    assertSpyCalls(movePreviousSpy, 1);
  });

  it("moves selection to next", () => {
    controller.handleEvent(keydown("PageDown"));
    assertSpyCalls(moveNextSpy, 1);
  });

  it("moves selection to first", () => {
    controller.handleEvent(keydown("Home"));
    assertSpyCalls(moveFirstSpy, 1);
  });

  it("moves selection to last", () => {
    controller.handleEvent(keydown("End"));
    assertSpyCalls(moveLastSpy, 1);
  });

  it("extends selection to previous on arrow", () => {
    controller.handleEvent(keydown("ArrowUp", { shiftKey: true }));
    assertSpyCalls(extendPreviousSpy, 1);
  });

  it("extends selection to next on arrow", () => {
    controller.handleEvent(keydown("ArrowDown", { shiftKey: true }));
    assertSpyCalls(extendNextSpy, 1);
  });

  it("extends selection to previous on page", () => {
    controller.handleEvent(keydown("PageUp", { shiftKey: true }));
    assertSpyCalls(extendPreviousSpy, 1);
  });

  it("extends selection to next on page", () => {
    controller.handleEvent(keydown("PageDown", { shiftKey: true }));
    assertSpyCalls(extendNextSpy, 1);
  });

  it("extends selection to first", () => {
    controller.handleEvent(keydown("Home", { shiftKey: true }));
    assertSpyCalls(extendFirstSpy, 1);
  });

  it("extends selection to last", () => {
    controller.handleEvent(keydown("End", { shiftKey: true }));
    assertSpyCalls(extendLastSpy, 1);
  });

  it("moves selection up", () => {
    controller.handleEvent(keydown("ArrowUp", { metaKey: true }));
    assertSpyCalls(editUpSpy, 1);
  });

  it("moves selection down", () => {
    controller.handleEvent(keydown("ArrowDown", { metaKey: true }));
    assertSpyCalls(editDownSpy, 1);
  });

  it("moves selection previous", () => {
    controller.handleEvent(keydown("PageUp", { metaKey: true }));
    assertSpyCalls(editPreviousSpy, 1);
  });

  it("moves selection next", () => {
    controller.handleEvent(keydown("PageDown", { metaKey: true }));
    assertSpyCalls(editNextSpy, 1);
  });
});

describe("controller tool binding", () => {
  let controller;

  beforeEach(async () => {
    controller = await setup();
  });

  it("selects data", () => {
    using selectSpy = spy(controller.tools.search, "select");

    controller.handleEvent(keydown("F1"));
    assertSpyCall(selectSpy, 0, { args: [0] });

    controller.handleEvent(keydown("F2"));
    assertSpyCall(selectSpy, 1, { args: [1] });

    controller.handleEvent(keydown("F3"));
    assertSpyCall(selectSpy, 2, { args: [2] });

    controller.handleEvent(keydown("F4"));
    assertSpyCall(selectSpy, 3, { args: [3] });

    controller.handleEvent(keydown("F5"));
    assertSpyCall(selectSpy, 4, { args: [4] });

    controller.handleEvent(keydown("F6"));
    assertSpyCall(selectSpy, 5, { args: [5] });

    controller.handleEvent(keydown("F7"));
    assertSpyCall(selectSpy, 6, { args: [6] });

    controller.handleEvent(keydown("F8"));
    assertSpyCall(selectSpy, 7, { args: [7] });

    controller.handleEvent(keydown("F9"));
    assertSpyCall(selectSpy, 8, { args: [8] });
  });

  it("focuses the search bar in block mode", () => {
    const target = controller.tools.search.inputElement;

    using enterSpy = spy(controller.tools.search, "enter");
    using leaveSpy = spy(controller.tools.search, "leave");

    controller.handleEvent(keydown("s", { metaKey: true }));
    assertSpyCalls(enterSpy, 1);

    controller.handleEvent(keydown("s", { metaKey: true, target: target }));
    assertSpyCalls(leaveSpy, 1);
  });

  it("focuses the search bar in inline mode", () => {
    const target = controller.tools.search.inputElement;

    using enterSpy = spy(controller.tools.search, "enter");
    using leaveSpy = spy(controller.tools.search, "leave");

    controller.handleEvent(keydown("Enter"));

    controller.handleEvent(keydown("s", { metaKey: true }));
    assertSpyCalls(enterSpy, 1);

    controller.handleEvent(keydown("s", { metaKey: true, target: target }));
    assertSpyCalls(leaveSpy, 1);
  });

  // it("focuses the attribute bar in inline mode", () => {
  //   const target = controller.tools.attribute.inputElement;

  //   using enterSpy = spy(controller.tools.attribute, "enter");
  //   using leaveSpy = spy(controller.tools.attribute, "leave");

  //   controller.handleEvent(keydown("Enter"));

  //   controller.handleEvent(keydown("e", { metaKey: true }));
  //   assertSpyCalls(enterSpy, 1);

  //   controller.handleEvent(keydown("e", { metaKey: true, target: target }));
  //   assertSpyCalls(leaveSpy, 1);
  // });
});

describe("controller drag", () => {
  let controller;
  let scroll;
  let target;
  let captured;

  const rect = {
    top: 0,
    left: 0,
    width: 100,
    height: 100,
  };

  beforeEach(async () => {
    controller = await setup();
    globalThis.requestAnimationFrame = () => {};

    scroll = controller.document.querySelector("main");
    target = controller.document.querySelector("article > ol > li");

    scroll.getBoundingClientRect = () => rect;
    target.getBoundingClientRect = () => rect;

    target.releasePointerCapture = () => {
      captured = false;
    };
    target.setPointerCapture = () => {
      captured = true;
    };
    captured = false;
  });

  it("is initialized after move", () => {
    controller.handleEvent(
      pointerdown(target, { pointerId: 1, clientX: 0, clientY: 0 }),
    );
    controller.handleEvent(createEvent(
      pointermove(target, { pointerId: 1, clientX: 5, clientY: 5 }),
    ));
    expect(controller.drag).toBeDefined();
  });

  it("begins and ends", () => {
    controller.handleEvent(
      pointerdown(target, { pointerId: 1, clientX: 0, clientY: 0 }),
    );
    controller.handleEvent(createEvent(
      pointermove(target, { pointerId: 1, clientX: 5, clientY: 5 }),
    ));
    expect(captured).toBe(true);

    using moveSpy = spy(controller.drag, "move");
    using endSpy = spy(controller.drag, "end");

    controller.handleEvent(createEvent(
      pointermove(target, { pointerId: 1, clientX: 9, clientY: 9 }),
    ));
    controller.handleEvent(createEvent(
      pointerup(target, { pointerId: 1 }),
    ));
    expect(captured).toBe(false);

    assertSpyCalls(moveSpy, 1);
    assertSpyCalls(endSpy, 1);
  });

  it("begins and cancels", () => {
    controller.handleEvent(
      pointerdown(target, { pointerId: 1, clientX: 0, clientY: 0 }),
    );
    controller.handleEvent(createEvent(
      pointermove(target, { pointerId: 1, clientX: 5, clientY: 5 }),
    ));
    expect(captured).toBe(true);

    using moveSpy = spy(controller.drag, "move");
    using cancelSpy = spy(controller.drag, "cancel");

    controller.handleEvent(createEvent(
      pointermove(target, { pointerId: 1, clientX: 9, clientY: 9 }),
    ));
    controller.handleEvent(createEvent(
      pointercancel(target, { pointerId: 1 }),
    ));
    expect(captured).toBe(false);

    assertSpyCalls(moveSpy, 1);
    assertSpyCalls(cancelSpy, 1);
  });
});
