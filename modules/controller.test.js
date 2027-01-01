// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { assertSpyCall, assertSpyCalls, spy } from "@std/testing/mock";
import { Bindings } from "./bindings.js";
import { Calculator } from "./calculator.js";
import { Controller } from "./controller.js";
import { Data } from "./data.js";
import { MockDataTransfer } from "./datatransfer.mock.js";
import { normalize, parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Editor } from "./editor.js";
import { MockFile } from "./file.mock.js";
import { indexHTML } from "./index.html.js";
import { Metadata } from "./metadata.js";
import { Range, toEqualRange } from "./range.js";
import { Selection } from "./selection.js";
import { MockStorage } from "./storage.mock.js";
import { Tools } from "./tools.js";

expect.extend({
  toEqualRange,
});

function createEvent(type, entries) {
  return {
    type,
    ...entries,
    stopPropagation: () => {},
    preventDefault: () => {},
  };
}

function beforeinput(inputType, entries) {
  return createEvent("beforeinput", { inputType, ...entries });
}

function click(target, entries) {
  return createEvent("click", { target, ...entries });
}

function copy(dataTransfer) {
  return createEvent("copy", { clipboardData: dataTransfer });
}

function cut(dataTransfer) {
  return createEvent("cut", { clipboardData: dataTransfer });
}

function compositionend(data) {
  return createEvent("compositionend", { data });
}

function compositionstart() {
  return createEvent("compositionstart");
}

function compositionupdate() {
  return createEvent("compositionupdate");
}

function focusin(target) {
  return createEvent("focusin", { target });
}

function focusout(target) {
  return createEvent("focusout", { target });
}

function keydown(key, entries) {
  return createEvent("keydown", { key, ...entries });
}

function mousedown(target) {
  return createEvent("mousedown", { target });
}

function paste(dataTransfer) {
  return createEvent("paste", { clipboardData: dataTransfer });
}

function pointercancel(target, pointerId) {
  return createEvent("pointercancel", { target, pointerId });
}

function pointerdown(target, pointerId, clientX, clientY) {
  return createEvent("pointerdown", { target, pointerId, clientX, clientY });
}

function pointermove(target, pointerId, clientX, clientY) {
  return createEvent("pointermove", { target, pointerId, clientX, clientY });
}

function pointerup(target, pointerId) {
  return createEvent("pointerup", { target, pointerId });
}

function select(start, end) {
  return createEvent("select", { detail: { start, end } });
}

function selectionchange() {
  return createEvent("selectionchange");
}

describe("controller", () => {
  let document;
  let selection;
  let controller;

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
    selection = new Selection(document);

    const bindings = new Bindings();
    const storage = new MockStorage();
    const editor = new Editor(document, { bell: () => {} });
    const file = new MockFile();
    const data = await Data.init(document, storage, (_) => true);
    const calculator = new Calculator(document);
    const tools = new Tools(document, storage, data, selection, editor);

    controller = new Controller(
      document,
      bindings,
      selection,
      editor,
      file,
      data,
      calculator,
      tools,
    );

    selection.refresh();
  });

  const handle = async (event) => {
    return await controller.handleEvent(event);
  };

  describe("editing", () => {
    it("initializes", () => {
      expect(normalize(document.body).outerHTML).toMatch(
        /<article><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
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

    it("deletes a selection", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 12));
      await handle(beforeinput("deleteContent"));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha charlie<.p><.li><.ol>/,
      );
    });

    it("deletes a selection backward", async () => {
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

    it("deletes a selection forward", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 12));
      await handle(beforeinput("deleteContentForward"));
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

    it("styles output", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 11));
      await handle(keydown("m", { metaKey: true }));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha <output.*bravo.*.output> charlie<.p><.li><.ol>/,
      );
    });

    it("styles mark", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 11));
      await handle(keydown("h", { metaKey: true }));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha <mark>bravo<.mark> charlie<.p><.li><.ol>/,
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
      await handle(keydown("¡", { metaKey: true, altKey: true }));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p.*heading.*>alpha<.p><.li><.ol>/,
      );
    });

    it("makes paragraph", async () => {
      await handle(keydown("™", { metaKey: true, altKey: true }));
      expect(normalize(document.body).outerHTML).toMatch(
        /<article><p>Untitled<.p>/,
      );
    });

    it("makes collapsed", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("∞", { metaKey: true, altKey: true }));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li data-collapsed="true"><p><.p><.li><.ol>/,
      );
    });

    it("makes table", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("•", { metaKey: true, altKey: true }));
      await handle(keydown("§", { metaKey: true, altKey: true }));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol class="table"><li><p><.p><.li><.ol>/,
      );
    });

    it("makes ordered list", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("•", { metaKey: true, altKey: true }));
      await handle(keydown("¶", { metaKey: true, altKey: true }));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p><.p><.li><.ol>/,
      );
    });

    it("makes unordered list", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("¶", { metaKey: true, altKey: true }));
      await handle(keydown("•", { metaKey: true, altKey: true }));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol class="unordered"><li><p><.p><.li><.ol>/,
      );
    });

    it("makes flat list", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("•", { metaKey: true, altKey: true }));
      await handle(keydown("º", { metaKey: true, altKey: true }));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol class="flat"><li><p><.p><.li><.ol>/,
      );
    });

    it("makes ordered list deep", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("8", { metaKey: true, shiftKey: true }));
      await handle(
        keydown("‡", { metaKey: true, shiftKey: true, altKey: true }),
      );
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p><.p><.li><.ol>/,
      );
    });

    it("makes unordered list deep", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("7", { metaKey: true, shiftKey: true }));
      await handle(
        keydown("°", { metaKey: true, shiftKey: true, altKey: true }),
      );
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol class="unordered"><li><p><.p><.li><.ol>/,
      );
    });

    it("makes flat list deep", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("8", { metaKey: true, shiftKey: true }));
      await handle(
        keydown("‚", { metaKey: true, shiftKey: true, altKey: true }),
      );
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol class="flat"><li><p><.p><.li><.ol>/,
      );
    });

    it("creates a sibling in block mode", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { metaKey: true }));
      await handle(beforeinput("insertText", { data: "created" }));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<li><p><.p><.li><li><p>created<.p><.li>/,
      );
      expect(selection.getBlockRange()).toEqualRange(
        Range.at("main li + li").in(document),
      );
    });

    it("creates a child", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { altKey: true }));
      await handle(beforeinput("insertText", { data: "created" }));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<li><p><.p><ol><li><p>created<.p><.li><.ol><.li><.ol>/,
      );
      expect(selection.getBlockRange()).toEqualRange(
        Range.at("main li > ol > li").in(document),
      );
    });

    it("creates a sibling before", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { metaKey: true, altKey: true }));
      await handle(beforeinput("insertText", { data: "created" }));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<li><p>created<.p><.li><li><p><.p><.li>/,
      );
      expect(selection.getBlockRange()).toEqualRange(
        Range.at("main li").in(document),
      );
    });

    it("creates a selected sibling", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { metaKey: true, shiftKey: true }));
      expect(selection.getBlockRange()).toEqualRange(
        Range.at("main li + li").toNext().in(document),
      );
    });

    it("creates a selected child", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { altKey: true, shiftKey: true }));
      expect(selection.getBlockRange()).toEqualRange(
        Range.at("main li > ol > li").toNext().in(document),
      );
    });

    it("creates a selected sibling before", async () => {
      await handle(keydown("ArrowDown"));
      await handle(
        keydown("Enter", { metaKey: true, altKey: true, shiftKey: true }),
      );
      expect(selection.getBlockRange()).toEqualRange(
        Range.at("main li").toNext().in(document),
      );
    });

    it("pastes a block after", async () => {
      const dataTransfer = MockDataTransfer.withHTML("<li><p>pasted</p></li>");
      await handle(keydown("ArrowDown"));
      await handle(paste(dataTransfer));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p><.p><.li><li><p>pasted<.p><.li><.ol>/,
      );
    });

    it("pastes a block overtop", async () => {
      const dataTransfer = MockDataTransfer.withHTML("<li><p>pasted</p></li>");
      await handle(keydown("ArrowDown"));
      await handle(keydown("ArrowDown", { shiftKey: true }));
      await handle(paste(dataTransfer));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>pasted<.p><.li><.ol>/,
      );
    });

    it("pastes a block multiple", async () => {
      const dataTransfer = MockDataTransfer.withHTML("<li><p>pasted</p></li>");
      await handle(keydown("ArrowDown"));
      await handle(keydown("ArrowDown", { shiftKey: true }));
      await handle(paste(dataTransfer));
      await handle(paste(dataTransfer));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>pasted<.p><.li><li><p>pasted<.p><.li><.ol>/,
      );
    });

    it("copies and pastes a block", async () => {
      const dataTransfer = new MockDataTransfer();
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha" }));
      await handle(keydown("Enter"));
      await handle(keydown("Enter", { metaKey: true }));
      await handle(beforeinput("insertText", { data: "bravo" }));
      await handle(keydown("Enter"));
      await handle(keydown("ArrowUp"));
      await handle(keydown("ArrowUp", { shiftKey: true }));
      await handle(copy(dataTransfer));
      await handle(keydown("ArrowDown"));
      await handle(keydown("ArrowDown"));
      await handle(paste(dataTransfer));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha<.p><.li><li><p>bravo<.p><.li><li><p>alpha<.p><.li><.ol>/,
      );
    });

    it("cuts and pastes a block", async () => {
      const dataTransfer = new MockDataTransfer();
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha" }));
      await handle(keydown("Enter"));
      await handle(keydown("Enter", { metaKey: true }));
      await handle(beforeinput("insertText", { data: "bravo" }));
      await handle(keydown("Enter"));
      await handle(keydown("ArrowUp"));
      await handle(keydown("ArrowUp", { shiftKey: true }));
      await handle(cut(dataTransfer));
      await handle(keydown("ArrowDown"));
      await handle(paste(dataTransfer));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>bravo<.p><.li><li><p>alpha<.p><.li><.ol>/,
      );
    });

    it("pastes text", async () => {
      const dataTransfer = MockDataTransfer.withPlain("text");
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 11));
      await handle(paste(dataTransfer));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha text charlie<.p><.li><.ol>/,
      );
    });

    it("pastes html", async () => {
      const dataTransfer = MockDataTransfer.withHTML("<i>text</i>");
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 11));
      await handle(paste(dataTransfer));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha <i>text<.i> charlie<.p><.li><.ol>/,
      );
    });

    it("copies text", async () => {
      const dataTransfer = new MockDataTransfer();
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 11));
      await handle(copy(dataTransfer));
      await handle(keydown("Enter"));
      expect(dataTransfer.getData("text/html")).toBe("bravo");
      expect(dataTransfer.getData("text/plain")).toBe("bravo");
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha bravo charlie<.p><.li><.ol>/,
      );
    });

    it("copies html", async () => {
      const dataTransfer = new MockDataTransfer();
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 11));
      await handle(keydown("b", { metaKey: true }));
      await handle(copy(dataTransfer));
      await handle(keydown("Enter"));
      expect(dataTransfer.getData("text/html")).toBe("<b>bravo</b>");
      expect(dataTransfer.getData("text/plain")).toBe("bravo");
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha <b>bravo<.b> charlie<.p><.li><.ol>/,
      );
    });

    it("cuts text", async () => {
      const dataTransfer = new MockDataTransfer();
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 12));
      await handle(cut(dataTransfer));
      await handle(keydown("Enter"));
      expect(dataTransfer.getData("text/html")).toBe("bravo ");
      expect(dataTransfer.getData("text/plain")).toBe("bravo ");
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha charlie<.p><.li><.ol>/,
      );
    });

    it("cuts html", async () => {
      const dataTransfer = new MockDataTransfer();
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "alpha bravo charlie" }));
      await handle(select(6, 11));
      await handle(keydown("b", { metaKey: true }));
      await handle(cut(dataTransfer));
      await handle(keydown("Enter"));
      expect(dataTransfer.getData("text/html")).toBe("<b>bravo</b>");
      expect(dataTransfer.getData("text/plain")).toBe("bravo");
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p>alpha..charlie<.p><.li><.ol>/,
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
        /<main><article><p.*>.*<.p><ol><li><p><.p><.li><.ol><.article><.main>/,
      );
    });

    it("renames the root", async () => {
      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "Renamed" }));
      await handle(keydown("Enter"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<p.*>Renamed<.p>/,
      );
    });

    it("deletes a sibling", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { metaKey: true }));
      await handle(keydown("Enter"));

      await handle(keydown("ArrowDown"));
      await handle(keydown("ArrowDown", { shiftKey: true }));
      await handle(keydown("Backspace"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p><.p><.li><.ol>/,
      );
    });

    it("deletes a child", async () => {
      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter", { altKey: true }));
      await handle(keydown("Enter"));

      await handle(keydown("ArrowDown"));
      await handle(keydown("ArrowDown", { shiftKey: true }));
      await handle(keydown("Backspace"));
      expect(normalize(document.body).outerHTML).toMatch(
        /<ol><li><p><.p><.li><.ol>/,
      );
    });

    it("deletes the root", async () => {
      using deleteSpy = spy(controller.data, "delete");

      await handle(keydown("Enter"));
      await handle(beforeinput("insertText", { data: "Renamed" }));
      await handle(keydown("Enter"));
      await handle(keydown("Backspace"));

      assertSpyCalls(deleteSpy, 1);
    });
  });

  describe("mode", () => {
    let target;
    let enterSpy;
    let leaveSpy;
    let focusSpy;
    let blurSpy;

    beforeEach(() => {
      enterSpy = spy(controller.selection, "enterEditable");
      leaveSpy = spy(controller.selection, "leaveEditable");

      target = document.querySelector(".heading");
      focusSpy = spy(target, "focus");
      blurSpy = spy(target, "blur");
    });

    it("starts in block mode", () => {
      expect(controller.mode).toBe(true);
    });

    it("enters inline mode", async () => {
      await handle(keydown("Enter"));

      expect(controller.mode).toBe(false);

      assertSpyCalls(focusSpy, 1);
    });

    it("sets block mode with focus", async () => {
      await handle(focusin(target));

      expect(controller.mode).toBe(false);

      assertSpyCalls(enterSpy, 1);
      assertSpyCalls(focusSpy, 0);

      await handle(focusout(target));

      expect(controller.mode).toBe(true);

      assertSpyCalls(leaveSpy, 1);
      assertSpyCalls(blurSpy, 0);
    });

    it("returns to block mode on Enter", async () => {
      await handle(keydown("Enter"));
      await handle(keydown("Enter"));

      expect(controller.mode).toBe(true);
      expect(controller.selection.getBlockRange().isEmpty()).toBe(true);

      assertSpyCalls(focusSpy, 1);
      assertSpyCalls(blurSpy, 1);
    });

    it("returns to block mode on Escape", async () => {
      await handle(keydown("Enter"));
      await handle(keydown("Escape"));

      expect(controller.mode).toBe(true);
      expect(controller.selection.getBlockRange().isEmpty()).toBe(true);

      assertSpyCalls(focusSpy, 1);
      assertSpyCalls(blurSpy, 1);
    });

    it("logs a checkPoint error", async () => {
      using logger = spy(console, "error");

      controller.data.store = () => {
        throw new Error("failure");
      };
      controller.checkPoint();

      await controller.checkPointPromise;

      expect(logger.calls[0].args[0].message).toMatch(/failure/);
    });
  });

  describe("events", () => {
    it("centers the view", async () => {
      using centerSpy = spy(controller.selection, "center");

      await handle(keydown(" "));

      assertSpyCalls(centerSpy, 1);
    });

    it("stops dragover", async () => {
      const event = createEvent("dragover", { dataTransfer: {} });
      const preventDefaultSpy = spy(event, "preventDefault");

      await handle(event);
      assertSpyCalls(preventDefaultSpy, 1);
    });

    it("stops drop", async () => {
      const event = createEvent("drop", { dataTransfer: {} });
      const preventDefaultSpy = spy(event, "preventDefault");

      await handle(event);

      assertSpyCalls(preventDefaultSpy, 1);
    });

    it("preserves inline mode on menu title click", async () => {
      const event = mousedown(document.querySelector(".menu-title"));
      using preventDefaultSpy = spy(event, "preventDefault");

      await handle(event);

      assertSpyCalls(preventDefaultSpy, 1);
    });

    it("preserves inline mode on menu item click", async () => {
      const event = mousedown(document.querySelector(".menu-item"));
      using preventDefaultSpy = spy(event, "preventDefault");

      await handle(event);

      assertSpyCalls(preventDefaultSpy, 1);
    });

    it("clicks once for editable and twice for inline", async () => {
      const target = document.querySelector("LI P");

      await handle(click(target));
      expect(target.classList.contains("editable")).toBe(true);

      await handle(click(target));
      expect(controller.mode).toBe(false);
    });
  });

  describe("attribute", () => {
    let showSpy;
    let hideSpy;

    beforeEach(async () => {
      const data = `
        <body>
          <main>
            <article>
              <p class="heading">Title</p>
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

      showSpy = spy(controller.tools.attribute, "showEditor");
      hideSpy = spy(controller.tools.attribute, "hideEditor");
    });

    it("lets tag click fall to default", async () => {
      const event = click(document.querySelector("P > A"));
      const preventDefaultSpy = spy(event, "preventDefault");

      await handle(event);

      assertSpyCalls(preventDefaultSpy, 0);
    });

    it("hides attribute editor with no inline selection", async () => {
      const target = document.querySelector("ARTICLE");

      controller.selection.selectBlock(target);
      await handle(selectionchange());

      assertSpyCalls(hideSpy, 1);
    });

    it("hides attribute editor in block", async () => {
      const range = Range.at("P").atText(0).toText(1).in(document);

      controller.selection.setInlineRange(range);
      await handle(selectionchange());

      assertSpyCalls(hideSpy, 1);
    });

    it("shows attribute editor in inline mode in anchor", async () => {
      const range = Range.at("P > A").atText(0).toText(1).in(document);

      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));

      controller.selection.setInlineRange(range);
      await handle(selectionchange());

      assertSpyCalls(showSpy, 1);
    });

    it("hides attribute editor in inline mode in non-anchor", async () => {
      const range = Range.at("P").atText(0).toText(1).in(document);

      await handle(keydown("ArrowDown"));
      await handle(keydown("Enter"));

      controller.selection.setInlineRange(range);
      await handle(selectionchange());

      assertSpyCalls(hideSpy, 1);
    });

    it("focuses the attribute editor in inline mode", async () => {
      const target = controller.tools.attribute.inputElement;

      using enterSpy = spy(controller.tools.attribute, "enter");
      using leaveSpy = spy(controller.tools.attribute, "leave");

      await handle(keydown("Enter"));

      await handle(keydown("e", { metaKey: true }));
      assertSpyCalls(enterSpy, 1);

      await handle(keydown("e", { metaKey: true, target }));
      assertSpyCalls(leaveSpy, 1);
    });
  });

  describe("cursor", () => {
    let moveUpSpy;
    let moveDownSpy;
    let moveLeftSpy;
    let moveRightSpy;

    let movePreviousSpy;
    let moveNextSpy;
    let moveFirstSpy;
    let moveLastSpy;
    let moveBeginningSpy;
    let moveEndSpy;

    let extendPreviousSpy;
    let extendNextSpy;
    let extendFirstSpy;
    let extendLastSpy;

    let editUpSpy;
    let editDownSpy;
    let editPreviousSpy;
    let editNextSpy;

    beforeEach(async () => {
      const data = `
        <body>
          <main>
            <article>
              <p>Title</p>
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
        Range.at("ol > li > ol > li").in(document),
      );

      moveUpSpy = spy(selection, "moveUp");
      moveDownSpy = spy(selection, "moveDown");
      moveLeftSpy = spy(selection, "moveLeft");
      moveRightSpy = spy(selection, "moveRight");

      movePreviousSpy = spy(selection, "movePrevious");
      moveNextSpy = spy(selection, "moveNext");
      moveFirstSpy = spy(selection, "moveFirst");
      moveLastSpy = spy(selection, "moveLast");
      moveBeginningSpy = spy(selection, "moveBeginning");
      moveEndSpy = spy(selection, "moveEnd");

      extendPreviousSpy = spy(selection, "extendPrevious");
      extendNextSpy = spy(selection, "extendNext");
      extendFirstSpy = spy(selection, "extendFirst");
      extendLastSpy = spy(selection, "extendLast");

      editUpSpy = spy(controller.editor, "moveUp");
      editDownSpy = spy(controller.editor, "moveDown");
      editPreviousSpy = spy(controller.editor, "movePrevious");
      editNextSpy = spy(controller.editor, "moveNext");
    });

    it("moves selection up", async () => {
      await handle(keydown("ArrowUp"));
      assertSpyCalls(moveUpSpy, 1);
    });

    it("moves selection down", async () => {
      await handle(keydown("ArrowDown"));
      assertSpyCalls(moveDownSpy, 1);
    });

    it("moves selection left", async () => {
      await handle(keydown("ArrowLeft"));
      assertSpyCalls(moveLeftSpy, 1);
    });

    it("moves selection right", async () => {
      await handle(keydown("ArrowRight"));
      assertSpyCalls(moveRightSpy, 1);
    });

    it("moves selection to previous", async () => {
      await handle(keydown("PageUp"));
      assertSpyCalls(movePreviousSpy, 1);
    });

    it("moves selection to next", async () => {
      await handle(keydown("PageDown"));
      assertSpyCalls(moveNextSpy, 1);
    });

    it("moves selection to first", async () => {
      await handle(keydown("Home"));
      assertSpyCalls(moveFirstSpy, 1);
    });

    it("moves selection to last", async () => {
      await handle(keydown("End"));
      assertSpyCalls(moveLastSpy, 1);
    });

    it("moves selection to beginning", async () => {
      await handle(keydown("Enter"));
      await handle(keydown("Home"));
      assertSpyCalls(moveBeginningSpy, 1);
    });

    it("moves selection to end", async () => {
      await handle(keydown("Enter"));
      await handle(keydown("End"));
      assertSpyCalls(moveEndSpy, 1);
    });

    it("extends selection to previous on arrow", async () => {
      await handle(keydown("ArrowUp", { shiftKey: true }));
      assertSpyCalls(extendPreviousSpy, 1);
    });

    it("extends selection to next on arrow", async () => {
      await handle(keydown("ArrowDown", { shiftKey: true }));
      assertSpyCalls(extendNextSpy, 1);
    });

    it("extends selection to previous on page", async () => {
      await handle(keydown("PageUp", { shiftKey: true }));
      assertSpyCalls(extendPreviousSpy, 1);
    });

    it("extends selection to next on page", async () => {
      await handle(keydown("PageDown", { shiftKey: true }));
      assertSpyCalls(extendNextSpy, 1);
    });

    it("extends selection to first", async () => {
      await handle(keydown("Home", { shiftKey: true }));
      assertSpyCalls(extendFirstSpy, 1);
    });

    it("extends selection to last", async () => {
      await handle(keydown("End", { shiftKey: true }));
      assertSpyCalls(extendLastSpy, 1);
    });

    it("moves selection up", async () => {
      await handle(keydown("ArrowUp", { metaKey: true }));
      assertSpyCalls(editUpSpy, 1);
    });

    it("moves selection down", async () => {
      await handle(keydown("ArrowDown", { metaKey: true }));
      assertSpyCalls(editDownSpy, 1);
    });

    it("moves selection previous", async () => {
      await handle(keydown("PageUp", { metaKey: true }));
      assertSpyCalls(editPreviousSpy, 1);
    });

    it("moves selection next", async () => {
      await handle(keydown("PageDown", { metaKey: true }));
      assertSpyCalls(editNextSpy, 1);
    });
  });

  describe("tools", () => {
    it("selects data", async () => {
      using selectSpy = spy(controller.tools.search, "select");

      await handle(keydown("F1"));
      assertSpyCall(selectSpy, 0, { args: [0] });

      await handle(keydown("F2"));
      assertSpyCall(selectSpy, 1, { args: [1] });

      await handle(keydown("F3"));
      assertSpyCall(selectSpy, 2, { args: [2] });

      await handle(keydown("F4"));
      assertSpyCall(selectSpy, 3, { args: [3] });

      await handle(keydown("F5"));
      assertSpyCall(selectSpy, 4, { args: [4] });

      await handle(keydown("F6"));
      assertSpyCall(selectSpy, 5, { args: [5] });

      await handle(keydown("F7"));
      assertSpyCall(selectSpy, 6, { args: [6] });

      await handle(keydown("F8"));
      assertSpyCall(selectSpy, 7, { args: [7] });

      await handle(keydown("F9"));
      assertSpyCall(selectSpy, 8, { args: [8] });
    });

    it("focuses the search bar in block mode", async () => {
      const target = controller.tools.search.inputElement;

      using enterSpy = spy(controller.tools.search, "enter");
      using leaveSpy = spy(controller.tools.search, "leave");

      await handle(keydown("s", { metaKey: true }));
      assertSpyCalls(enterSpy, 1);

      await handle(keydown("s", { metaKey: true, target }));
      assertSpyCalls(leaveSpy, 1);
    });

    it("focuses the search bar in inline mode", async () => {
      const target = controller.tools.search.inputElement;

      using enterSpy = spy(controller.tools.search, "enter");
      using leaveSpy = spy(controller.tools.search, "leave");

      await handle(keydown("Enter"));

      await handle(keydown("s", { metaKey: true }));
      assertSpyCalls(enterSpy, 1);

      await handle(keydown("s", { metaKey: true, target }));
      assertSpyCalls(leaveSpy, 1);
    });
  });

  describe("drag", () => {
    let scroll;
    let target;
    let captured;

    const rect = {
      top: 0,
      left: 0,
      width: 100,
      height: 100,
    };

    beforeEach(() => {
      globalThis.requestAnimationFrame = () => {};

      scroll = document.querySelector("main");
      target = document.querySelector("article > ol > li");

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

    it("is initialized after move", async () => {
      await handle(pointerdown(target, 1, 0, 0));
      await handle(pointermove(target, 1, 5, 5));

      expect(controller.drag).toBeDefined();
    });

    it("begins and ends", async () => {
      await handle(pointerdown(target, 1, 0, 0));
      await handle(pointermove(target, 1, 5, 5));

      expect(captured).toBe(true);

      using moveSpy = spy(controller.drag, "move");
      using endSpy = spy(controller.drag, "end");

      await handle(pointermove(target, 1, 9, 9));
      await handle(pointerup(target, 1));

      expect(captured).toBe(false);

      assertSpyCalls(moveSpy, 1);
      assertSpyCalls(endSpy, 1);
    });

    it("begins and cancels", async () => {
      await handle(pointerdown(target, 1, 0, 0));
      await handle(pointermove(target, 1, 5, 5));

      expect(captured).toBe(true);

      using moveSpy = spy(controller.drag, "move");
      using cancelSpy = spy(controller.drag, "cancel");

      await handle(pointermove(target, 1, 9, 9));
      await handle(pointercancel(target, 1));

      expect(captured).toBe(false);

      assertSpyCalls(moveSpy, 1);
      assertSpyCalls(cancelSpy, 1);
    });
  });

  describe("fkeys", () => {
    it("activates settings", async () => {
      globalThis.location = { href: "href" };

      await handle(keydown("F1", { metaKey: true }));

      expect(globalThis.location.href).toMatch(/settings/);
    });

    it("clears the log", async () => {
      using logger = spy(console, "clear");

      await handle(keydown("F2", { metaKey: true }));

      assertSpyCalls(logger, 1);
    });

    it("exports one", async () => {
      controller.file.timePasses(1);
      await handle(keydown("F10", { metaKey: true }));

      expect(controller.file.filesystem.get("1")).toMatch(
        /<article.*><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
      );
    });

    it("exports one twice", async () => {
      controller.file.timePasses(1);
      await handle(keydown("F10", { metaKey: true }));

      controller.file.timePasses(2);
      await handle(keydown("F10", { metaKey: true }));

      expect(controller.file.filesystem.get("1")).toMatch(
        /<article.*><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
      );
      expect(controller.file.filesystem.get("2")).toMatch(
        /<article.*><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
      );
    });

    it("exports all", async () => {
      await controller.data.create("Alpha");
      await controller.data.create("Bravo");

      controller.file.timePasses(1);
      await handle(keydown("F11", { metaKey: true }));

      expect(controller.file.filesystem.get("1")).toMatch(
        /<article.*><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
      );
      expect(controller.file.filesystem.get("1")).toMatch(
        /<article.*><p.*>Alpha<.p><ol><li><p><.p><.li><.ol><.article>/,
      );
      expect(controller.file.filesystem.get("1")).toMatch(
        /<article.*><p.*>Bravo<.p><ol><li><p><.p><.li><.ol><.article>/,
      );
    });

    it("imports", async () => {
      controller.file.filesystem.set(
        "exported.html",
        `
        <html>
          <body>
            <main>
              <article><p>Gamma</p></article>
              <article><p>Delta</p></article>
            </main>
          </body>
        </html>`,
      );

      controller.file.userSelects("exported.html");
      await handle(keydown("F12", { metaKey: true }));

      await controller.data.lucky("Gamma");
      expect(normalize(document.body).outerHTML).toMatch(
        /<p>Gamma<.p>/,
      );
      await controller.data.lucky("Delta");
      expect(normalize(document.body).outerHTML).toMatch(
        /<p>Delta<.p>/,
      );
    });

    it("handles bad import name", async () => {
      controller.file.userSelects("mynovel.docx");
      await handle(keydown("F12", { metaKey: true }));

      expect(normalize(document.body).outerHTML).toMatch(
        /<article><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
      );
    });

    it("handles bad import file", async () => {
      controller.file.filesystem.set(
        "exported.html",
        `
        <html>
          <body>
            <p>Junk</p>
          </body>
        </html>`,
      );

      controller.file.userSelects("exported.html");
      await handle(keydown("F12", { metaKey: true }));

      expect(normalize(document.body).outerHTML).toMatch(
        /<article><p.*>Untitled<.p><ol><li><p><.p><.li><.ol><.article>/,
      );
    });
  });

  describe("logging", () => {
    const good = { isConnected: true };
    const bad = { isConnected: false };

    it("logs block state", () => {
      using logger = spy(console, "group");

      controller.mode = true;
      controller.logState({ type: "test" });

      const logs = logger.calls.map((c) => c.args.join(" "));
      expect(logs.some((l) => l.match(/STATE test/))).toBe(true);
      expect(logs.some((l) => l.match(/mode: BLOCK/))).toBe(true);
    });

    it("logs inline state", () => {
      using logger = spy(console, "group");

      controller.mode = false;
      controller.logState({ type: "test" });

      const logs = logger.calls.map((c) => c.args.join(" "));
      console.log(logs);
      expect(logs.some((l) => l.match(/STATE test/))).toBe(true);
      expect(logs.some((l) => l.match(/mode: INLINE/))).toBe(true);
    });

    // TODO: logState no longer calls getBlockRange.
    // it("logs block ok", () => {
    //   using logger = spy(console, "log");

    //   selection.getBlockRange = () => ({
    //     at: { reference: good, container: good },
    //     to: { reference: good, container: good },
    //   });
    //   controller.logState({ type: "test" });

    //   const logs = logger.calls.map((c) => c.args.join(" "));
    //   expect(logs.some((l) => l.match(/BLOCK at.*green/))).toBe(true);
    //   expect(logs.some((l) => l.match(/BLOCK to.*green/))).toBe(true);
    // });

    // TODO: logState no longer calls getInlineRange.
    // it("logs inline ok", () => {
    //   using logger = spy(console, "log");

    //   selection.getInlineRange = () => ({
    //     at: { reference: 0, container: good },
    //     to: { reference: 0, container: good },
    //   });
    //   controller.logState({ type: "test" });

    //   const logs = logger.calls.map((c) => c.args.join(" "));
    //   expect(logs.some((l) => l.match(/INLINE at.*green/))).toBe(true);
    //   expect(logs.some((l) => l.match(/INLINE to.*green/))).toBe(true);
    // });

    // TODO: logState no longer calls getBlockRange.
    // it("logs block error", () => {
    //   using logger = spy(console, "log");

    //   selection.getBlockRange = () => ({
    //     at: { reference: bad, container: bad },
    //     to: { reference: bad, container: bad },
    //   });
    //   controller.logState({ type: "test" });

    //   const logs = logger.calls.map((c) => c.args.join(" "));
    //   expect(logs.some((l) => l.match(/BLOCK at.*red/))).toBe(true);
    //   expect(logs.some((l) => l.match(/BLOCK to.*red/))).toBe(true);
    // });

    // TODO: logState no longer calls getInlineRange.
    // it("logs inline error", () => {
    //   using logger = spy(console, "log");

    //   selection.getInlineRange = () => ({
    //     at: { reference: "x", container: bad },
    //     to: { reference: "x", container: bad },
    //   });
    //   controller.logState({ type: "test" });

    //   const logs = logger.calls.map((c) => c.args.join(" "));
    //   expect(logs.some((l) => l.match(/INLINE at.*red/))).toBe(true);
    //   expect(logs.some((l) => l.match(/INLINE to.*red/))).toBe(true);
    // });

    it("enables logging when verbose is true", async () => {
      using logger = spy(console, "log");

      controller.verbose = true;

      await handle(keydown("ArrowDown"));

      const logs = logger.calls.map((c) => c.args.join(" "));
      expect(logs.some((l) => l.match(/EVENT keydown/))).toBe(true);
      expect(logs.some((l) => l.match(/STATE keydown/))).toBe(true);
    });

    it("disables logging when verbose is false", async () => {
      using logger = spy(console, "log");

      controller.verbose = false;

      await handle(keydown("ArrowDown"));

      const logs = logger.calls.map((c) => c.args.join(" "));
      expect(logs.some((l) => l.match(/EVENT keydown/))).toBe(false);
      expect(logs.some((l) => l.match(/STATE keydown/))).toBe(false);
    });
  });
});
