// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Editor } from "./modules/editor.js";
import { Selection } from "./modules/selection.js";
import { ALT, Bindings, META, NONE, SHIFT } from "./modules/bindings.js";

const editor = new Editor(document);
const selection = new Selection(document);
const bindings = new Bindings();

function _mode() {
  return selection.inBlockMode() ? "BLOCK" : "INLINE";
}

// insertCompositionText is not cancelable, so we can't intercept it and add it
// to the undo stack. It's going to hit the DOM, so just let it. When it starts,
// grab the text node contents. When it ends, put it back. Then do the insert.

let compositionStartValue;
let compositionStartRange;

document.addEventListener("compositionstart", (event) => {
  compositionStartValue = event.target.firstChild.nodeValue;
  compositionStartRange = selection.getInlineRange();
});

document.addEventListener("compositionend", (event) => {
  event.target.firstChild.nodeValue = compositionStartValue;
  selection.setInlinePoint(
    editor.insert(compositionStartRange, event.data).end,
  );
});

// Drag-and-drop is entirely omitted, as the position of the drop target can't
// be reliably inferred cross-browser.

document.addEventListener("dragenter", (event) => {
  event.preventDefault();
  event.dataTransfer.dropEffect = "none";
});

document.addEventListener("dragover", (event) => {
  event.preventDefault();
  event.dataTransfer.dropEffect = "none";
});

document.addEventListener("drop", (event) => {
  event.preventDefault();
});

//

document.addEventListener("blur", (event) => {
  console.log("blur: ", event);
});

document.addEventListener("focusout", (event) => {
  console.log("focusout: ", event);
  selection.toBlockMode(event.target);
});

document.addEventListener("focus", (event) => {
  console.log("focus: ", event);
});

document.addEventListener("focusin", (event) => {
  console.log("focusin: ", event);
  selection.toInlineMode(event.target);
});

// Intercept all insert and delete events and add them to the undo stack.
// All input (except insertCompositionText) is cancelled, so any input type
// not handled here is effectively disabled.

document.addEventListener("beforeinput", (event) => {
  switch (event.inputType) {
    case "insertCompositionText": {
      return;
    }
    case "insertFromPaste": {
      const data = event.dataTransfer?.getData("text") || event.data;
      selection.setInlinePoint(
        editor.insert(selection.getInlineRange(), data).end,
      );
      break;
    }
    case "insertReplacementText":
    case "insertText": {
      selection.setInlinePoint(
        editor.insert(selection.getInlineRange(), event.data).end,
      );
      break;
    }
    case "deleteByCut":
    case "deleteContent": {
      selection.setInlineRange(editor.delete(selection.getInlineRange()));
      break;
    }
    case "deleteContentBackward": {
      if (document.getSelection().isCollapsed) {
        document.getSelection().modify("extend", "backward", "character");
      }
      selection.setInlineRange(editor.delete(selection.getInlineRange()));
      break;
    }
    case "deleteContentForward": {
      if (document.getSelection().isCollapsed) {
        document.getSelection().modify("extend", "forward", "character");
      }
      selection.setInlineRange(editor.delete(selection.getInlineRange()));
      break;
    }
    case "deleteWordBackward": {
      document.getSelection().modify("extend", "backward", "word");
      selection.setInlineRange(editor.delete(selection.getInlineRange()));
      break;
    }
    case "deleteWordForward": {
      document.getSelection().modify("extend", "forward", "word");
      selection.setInlineRange(editor.delete(selection.getInlineRange()));
      break;
    }
    case "deleteHardLineBackward":
    case "deleteSoftLineBackward": {
      document.getSelection().modify("extend", "backward", "lineboundary");
      selection.setInlineRange(editor.delete(selection.getInlineRange()));
      break;
    }
    case "deleteHardLineForward":
    case "deleteSoftLineForward": {
      document.getSelection().modify("extend", "forward", "lineboundary");
      selection.setInlineRange(editor.delete(selection.getInlineRange()));
      break;
    }
  }
  event.preventDefault();
});

document.addEventListener("keydown", (event) => {
  const modifiers = //
    (event.altKey ? ALT : 0) +
    (event.metaKey ? META : 0) +
    (event.shiftKey ? SHIFT : 0);

  if (selection.inBlockMode()) {
    const func = bindings.getBlock(event.key, modifiers);
    if (func) {
      console.log("BLOCK keydown: ", event);
      selection.setBlockRange(func(selection.getBlockRange()));
      event.preventDefault();
    }
  } else {
    const func = bindings.getInline(event.key, modifiers);
    if (func) {
      console.log("INLINE keydown: ", event);
      selection.setInlineRange(func(selection.getInlineRange()));
      event.preventDefault();
    }
  }
});

bindings.setBlock("Enter", META, (range) => {
  const result = editor.createBlock(range);
  result.start.container.focus();
  return result;
});

bindings.setBlock("Backspace", NONE, (range) => {
  return editor.deleteBlock(range);
});

bindings.setAll("z", META, (_) => {
  return editor.undo();
});

bindings.setAll("z", META + SHIFT, (_) => {
  return editor.redo();
});

bindings.setInline("b", META, (range) => {
  return editor.strong(range);
});

bindings.setInline("i", META, (range) => {
  return editor.em(range);
});

bindings.setInline("Escape", NONE, (_) => {
  selection.blur();
});

bindings.setBlock("Escape", NONE, (_) => {
  selection.deselect();
});

bindings.setBlock("Enter", NONE, (_) => {
  selection.focus();
});

bindings.setBlock("ArrowUp", NONE, (_) => {
  selection.up(false);
});

bindings.setBlock("ArrowUp", SHIFT, (_) => {
  selection.up(true);
});

bindings.setBlock("ArrowDown", NONE, (_) => {
  selection.down(false);
});

bindings.setBlock("ArrowDown", SHIFT, (_) => {
  selection.down(true);
});
