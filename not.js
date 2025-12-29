// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Data } from "./modules/data.js";
import { Editor } from "./modules/editor.js";
import { Note } from "./modules/note.js";
import { Selection } from "./modules/selection.js";
import { Storage } from "./modules/storage.js";
import { ALT, Bindings, META, NONE, SHIFT } from "./modules/bindings.js";

let blockMode = true;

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
    selection.setInlinePoint(
      editor.insert(compositionStartRange, event.data).to,
    );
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

// When leaving focus on the title element, we might be renaming the Note.
// Rename checks for overwrite and confirms with the user if detected.
// If denied, returns the original name, so reset the title element text.

document.addEventListener("focusout", (event) => {
  selection.focusOut(event.target);
  blockMode = true;
  if (
    event.target.textContent.length > 0 &&
    event.target.parentNode.tagName === "MAIN"
  ) {
    data.renameAsync(event.target.textContent)
      .then((name) => {
        event.target.textContent = name;
      });
  } else {
    data.storeAsync();
  }
});

document.addEventListener("focusin", (event) => {
  selection.focusIn(event.target);
  blockMode = false;
});

// Clipboard handling

document.addEventListener("cut", (event) => {
  if (blockMode) {
    selection.setBlockRange(
      editor.cutBlock(selection.getBlockRange(), event.clipboardData),
    );
    event.preventDefault();
    data.storeAsync();
  }
});

document.addEventListener("copy", (event) => {
  if (blockMode) {
    selection.setBlockRange(
      editor.copyBlock(selection.getBlockRange(), event.clipboardData),
    );
    event.preventDefault();
  }
});

document.addEventListener("paste", (event) => {
  if (blockMode) {
    selection.setBlockRange(
      editor.pasteBlock(selection.getBlockRange(), event.clipboardData),
    );
    event.preventDefault();
    data.storeAsync();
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
      selection.setInlinePoint(
        editor.insert(selection.getInlineRange(), data).to,
      );
      break;
    }
    case "insertReplacementText":
    case "insertText": {
      const data = event.data;
      selection.setInlinePoint(
        editor.insert(selection.getInlineRange(), data).to,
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
  console.log(
    "keydown: " +
      (event.metaKey ? "Meta " : "") +
      (event.altKey ? "Alt " : "") +
      (event.ctrlKey ? "Control " : "") +
      (event.shiftKey ? "Shift " : "") +
      (`'${event.key}'`),
  );
  switch (event.key) {
    case "z": {
      if (event.metaKey) {
        const command = editor.undo();
        if (command) {
          if (command.isBlockMode()) {
            selection.setBlockRange(command.getPreRange());
          } else {
            selection.setInlineRange(command.getPreRange());
          }
        }
        event.preventDefault();
        data.storeAsync();
      }
      break;
    }

    case "y": {
      if (event.metaKey) {
        const command = editor.redo();
        if (command) {
          if (command.isBlockMode()) {
            selection.setBlockRange(command.getPostRange());
          } else {
            selection.setInlineRange(command.getPostRange());
          }
        }
        event.preventDefault();
        data.storeAsync();
      }
      break;
    }

    default: {
      const modifiers = //
        (event.altKey ? ALT : 0) +
        (event.metaKey ? META : 0) +
        (event.shiftKey ? SHIFT : 0);

      if (blockMode) {
        const func = bindings.getBlock(event.key, modifiers);
        if (func) {
          selection.setBlockRange(func(selection.getBlockRange()));
          event.preventDefault();
          data.storeAsync();
        }
      } else {
        const func = bindings.getInline(event.key, modifiers);
        if (func) {
          selection.setInlineRange(func(selection.getInlineRange()));
          event.preventDefault();
        }
      }
    }
  }
});

// Bind all key event handlers.

const bindings = new Bindings();

bindings.setBlock("Enter", ALT, (range) => editor.createChild(range));
bindings.setBlock("Enter", META, (range) => editor.createSibling(range));

bindings.setBlock("Backspace", NONE, (range) => {
  if (range.at.reference.tagName === "MAIN") {
    data.deleteAsync();
  } else {
    editor.deleteBlock(range);
  }
});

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

bindings.setBlock("s", META, (_) => data.focus());
bindings.setInline("s", META, (_) => data.focus());

bindings.setBlock("F1", NONE, (_) => data.select(0));
bindings.setBlock("F2", NONE, (_) => data.select(1));
bindings.setBlock("F3", NONE, (_) => data.select(2));
bindings.setBlock("F4", NONE, (_) => data.select(3));
bindings.setBlock("F5", NONE, (_) => data.select(4));
bindings.setBlock("F6", NONE, (_) => data.select(5));
bindings.setBlock("F7", NONE, (_) => data.select(6));
bindings.setBlock("F8", NONE, (_) => data.select(7));
bindings.setBlock("F9", NONE, (_) => data.select(8));

Note.parser = new DOMParser();

const storage = new Storage();
const selection = new Selection(document);
const data = new Data(document, storage, selection);
const editor = new Editor(document, data);
