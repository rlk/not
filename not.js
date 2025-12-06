// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { normalizeDocument } from "./modules/document.js";
import { Editor } from "./modules/editor.js";
import { Selection } from "./modules/selection.js";
import { ALT, Bindings, META, NONE, SHIFT } from "./modules/bindings.js";

function setState(state) {
  if (state) {
    if (state.blockMode) {
      selection.setBlockRange(state.range);
    } else {
      selection.setInlineRange(state.range);
    }
  }
}

function setStateAtEnd(state) {
  if (state) {
    if (state.blockMode) {
      selection.setBlockRange(state.range);
    } else {
      selection.setInlinePoint(state.range.end);
    }
  }
}

function getRange() {
  if (blockMode) {
    return selection.getBlockRange();
  } else {
    return selection.getInlineRange();
  }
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
  if (compositionStartValue) {
    event.target.firstChild.nodeValue = compositionStartValue;
    setStateAtEnd(editor.insert(compositionStartRange, event.data));
  }
  compositionStartValue = undefined;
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

// Focus handling

document.addEventListener("blur", (event) => {
  console.log("blur: ", event);
});

document.addEventListener("focusout", (event) => {
  setState(selection.focusOut(event.target));
  blockMode = true;
});

document.addEventListener("focus", (event) => {
  console.log("focus: ", event);
});

document.addEventListener("focusin", (event) => {
  setState(selection.focusIn(event.target));
  blockMode = false;
});

// Clipboard handling

document.addEventListener("cut", (event) => {
  console.log("cut: ", event);
  if (blockMode) {
    setState(editor.cutBlock(getRange(), event.clipboardData));
    event.preventDefault();
  }
});

document.addEventListener("copy", (event) => {
  console.log("copy: ", event);
  if (blockMode) {
    setState(editor.copyBlock(getRange(), event.clipboardData));
    event.preventDefault();
  }
});

document.addEventListener("paste", (event) => {
  console.log("paste: ", event);
  if (blockMode) {
    setState(editor.pasteBlock(getRange(), event.clipboardData));
    event.preventDefault();
  }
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
      setStateAtEnd(editor.insert(getRange(), data));
      break;
    }
    case "insertReplacementText":
    case "insertText": {
      setStateAtEnd(editor.insert(getRange(), event.data));
      break;
    }
    case "deleteByCut":
    case "deleteContent": {
      setState(editor.delete(getRange()));
      break;
    }
    case "deleteContentBackward": {
      if (document.getSelection().isCollapsed) {
        document.getSelection().modify("extend", "backward", "character");
      }
      setState(editor.delete(getRange()));
      break;
    }
    case "deleteContentForward": {
      if (document.getSelection().isCollapsed) {
        document.getSelection().modify("extend", "forward", "character");
      }
      setState(editor.delete(getRange()));
      break;
    }
    case "deleteWordBackward": {
      document.getSelection().modify("extend", "backward", "word");
      setState(editor.delete(getRange()));
      break;
    }
    case "deleteWordForward": {
      document.getSelection().modify("extend", "forward", "word");
      setState(editor.delete(getRange()));
      break;
    }
    case "deleteHardLineBackward":
    case "deleteSoftLineBackward": {
      document.getSelection().modify("extend", "backward", "lineboundary");
      setState(editor.delete(getRange()));
      break;
    }
    case "deleteHardLineForward":
    case "deleteSoftLineForward": {
      document.getSelection().modify("extend", "forward", "lineboundary");
      setState(editor.delete(getRange()));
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

  const range = getRange();
  const func = blockMode
    ? bindings.getBlock(event.key, modifiers)
    : bindings.getInline(event.key, modifiers);

  if (range && func) {
    setState(func(range));
    event.preventDefault();
  }
});

const bindings = new Bindings();

bindings.setBlock("Enter", ALT, (range) => editor.createChild(range));
bindings.setBlock("Enter", META, (range) => editor.createSibling(range));

bindings.setBlock("Backspace", NONE, (range) => editor.deleteBlock(range));

bindings.setAll("z", META, (_) => editor.undo());
bindings.setAll("z", META + SHIFT, (_) => editor.redo());

bindings.setBlock("1", META + SHIFT, (range) => editor.heading(range));
bindings.setBlock("2", META + SHIFT, (range) => editor.paragraph(range));
bindings.setBlock("7", META + SHIFT, (range) => editor.ordered(range));
bindings.setBlock("8", META + SHIFT, (range) => editor.unordered(range));

bindings.setInline("b", META, (range) => editor.strong(range));
bindings.setInline("i", META, (range) => editor.em(range));


bindings.setBlock("Enter", NONE, (range) => selection.enter(range));
bindings.setInline("Enter", NONE, (range) => selection.leave(range));
bindings.setInline("Escape", NONE, (range) => selection.leave(range));

bindings.setBlock(" ", NONE, (range) => selection.center(range));

bindings.setBlock("ArrowDown", NONE, (range) => selection.moveNext(range));
bindings.setBlock("ArrowDown", ALT, (range) => selection.jumpNext(range));
bindings.setBlock("ArrowDown", SHIFT, (range) => selection.selectNext(range));

bindings.setBlock("ArrowUp", NONE, (range) => selection.movePrevious(range));
bindings.setBlock("ArrowUp", ALT, (range) => selection.jumpPrevious(range));
bindings.setBlock("ArrowUp", SHIFT, (range) => selection.selectPrevious(range));

bindings.setBlock("ArrowLeft", NONE, (range) => selection.moveOut(range));

// TODO: Integrate this into the initialization.
normalizeDocument(document);

let blockMode = true;

const editor = new Editor(document);
const selection = new Selection(document);
