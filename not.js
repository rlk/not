// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Editor } from "./modules/editor.js";
import { Point } from "./modules/point.js";
import { Range } from "./modules/range.js";
import { Selection } from "./modules/selection.js";
import { ALT, Bindings, META, NONE, SHIFT } from "./modules/bindings.js";

const editor = new Editor(document);
const selection = new Selection(document);
const bindings = new Bindings();

function getRangeFromRange({ start, end }) {
  const range = document.createRange();
  range.setStart(start.toContainer(), start.toOffset());
  range.setEnd(end.toContainer(), end.toOffset());
  return range;
}

function getRangeFromPoint({ _, end }) {
  const range = document.createRange();
  range.setStart(end.toContainer(), end.toOffset());
  range.setEnd(end.toContainer(), end.toOffset());
  return range;
}

function setCurrentRange(range) {
  if (range) {
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(getRangeFromRange(range));
  }
}

function setCurrentPoint(range) {
  if (range) {
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(getRangeFromPoint(range));
  }
}

function getCurrentRange() {
  const range = document.getSelection().getRangeAt(0);
  return Range.from(
    Point.fromContainerOffset(range.startContainer, range.startOffset),
    Point.fromContainerOffset(range.endContainer, range.endOffset),
  );
}

// insertCompositionText is not cancelable, so we can't intercept it and add it
// to the undo stack. It's going to hit the DOM, so just let it. When it starts,
// grab the text node contents. When it ends, put it back. Then do the insert.

let compositionStartValue;
let compositionStartRange;

document.addEventListener("compositionstart", (event) => {
  compositionStartValue = event.target.firstChild.nodeValue;
  compositionStartRange = getCurrentRange();
});

document.addEventListener("compositionend", (event) => {
  event.target.firstChild.nodeValue = compositionStartValue;
  setCurrentPoint(editor.insert(compositionStartRange, event.data));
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
      setCurrentPoint(editor.insert(getCurrentRange(), data));
      break;
    }
    case "insertReplacementText":
    case "insertText": {
      setCurrentPoint(editor.insert(getCurrentRange(), event.data));
      break;
    }
    case "deleteByCut":
    case "deleteContent": {
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    }
    case "deleteContentBackward": {
      if (document.getSelection().isCollapsed) {
        document.getSelection().modify("extend", "backward", "character");
      }
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    }
    case "deleteContentForward": {
      if (document.getSelection().isCollapsed) {
        document.getSelection().modify("extend", "forward", "character");
      }
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    }
    case "deleteWordBackward": {
      document.getSelection().modify("extend", "backward", "word");
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    }
    case "deleteWordForward": {
      document.getSelection().modify("extend", "forward", "word");
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    }
    case "deleteHardLineBackward":
    case "deleteSoftLineBackward": {
      document.getSelection().modify("extend", "backward", "lineboundary");
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    }
    case "deleteHardLineForward":
    case "deleteSoftLineForward": {
      document.getSelection().modify("extend", "forward", "lineboundary");
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    }
  }
  event.preventDefault();
});

/*
document.addEventListener("keydown", (event) => {
  console.log("keydown: ", event);
  if (event.metaKey) {
    if (event.key === "b") {
      setCurrentRange(editor.strong(getCurrentRange()));
      event.preventDefault();
    }
    if (event.key === "i") {
      setCurrentRange(editor.em(getCurrentRange()));
      event.preventDefault();
    }
    if (event.key === "n") {
      editor.createEditable();
      event.preventDefault();
    }

    if (event.key === "z") {
      if (event.shiftKey) {
        setCurrentRange(editor.redo());
      } else {
        setCurrentRange(editor.undo());
      }
      event.preventDefault();
    }
  } else {
    if (event.key === "ArrowUp") {
      selection.up(event.metaKey, event.altKey, event.shiftKey);
    }
    if (event.key === "ArrowDown") {
      selection.down(event.metaKey, event.altKey, event.shiftKey);
    }
    if (event.key === "ArrowLeft") {
      selection.left(event.metaKey, event.altKey, event.shiftKey);
    }
    if (event.key === "ArrowRight") {
      selection.right(event.metaKey, event.altKey, event.shiftKey);
    }
    if (event.key === "Backspace") {
      editor.deleteEditable();
      event.preventDefault();
    }
    if (event.key === "Enter") {
      // selection.toInlineMode();
    }
    if (event.key === "Escape") {
      // selection.toBlockMode();
      document.getSelection().removeAllRanges();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
  }
});
*/

document.addEventListener("keydown", (event) => {
  function modifiers() {
    return (event.metaKey ? META : 0) +
      (event.altKey ? ALT : 0) +
      (event.shiftKey ? SHIFT : 0);
  }
  console.log("keydown: ", event);
  if (selection.blockMode()) {
    const func = bindings.getBlock(event.key, modifiers());
    if (func) {
      func();
      event.preventDefault();
    }
  } else {
    const func = bindings.getInline(event.key, modifiers());
    if (func) {
      setCurrentRange(func(getCurrentRange()));
      event.preventDefault();
    }
  }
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

bindings.setBlock("n", META, (blocks) => {
  return editor.createBlock(blocks);
});
