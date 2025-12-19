// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { normalizeNode } from "./modules/document.js";
import { Editor } from "./modules/editor.js";
import { Selection } from "./modules/selection.js";
import { Storage } from "./modules/storage.js";
import { ALT, Bindings, META, NONE, SHIFT } from "./modules/bindings.js";
import { Note } from "./modules/note.js";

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

// Focus handling

document.addEventListener("focusout", (event) => {
  selection.focusOut(event.target);
  blockMode = true;
});

document.addEventListener("focusin", (event) => {
  selection.focusIn(event.target);
  blockMode = false;
});

// Clipboard handling

document.addEventListener("cut", (event) => {
  if (blockMode) {
    const data = event.clipboardData;
    selection.setBlockRange(editor.cutBlock(selection.getBlockRange(), data));
    event.preventDefault();
  }
});

document.addEventListener("copy", (event) => {
  if (blockMode) {
    const data = event.clipboardData;
    selection.setBlockRange(editor.copyBlock(selection.getBlockRange(), data));
    event.preventDefault();
  }
});

document.addEventListener("paste", (event) => {
  if (blockMode) {
    const data = event.clipboardData;
    selection.setBlockRange(editor.pasteBlock(selection.getBlockRange(), data));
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
      const command = editor.undo();
      if (command) {
        if (command.isBlockMode()) {
          selection.setBlockRange(command.getPreRange());
        } else {
          selection.setInlineRange(command.getPreRange());
        }
      }
      event.preventDefault();
      break;
    }

    case "y": {
      const command = editor.redo();
      if (command) {
        if (command.isBlockMode()) {
          selection.setBlockRange(command.getPostRange());
        } else {
          selection.setInlineRange(command.getPostRange());
        }
      }
      event.preventDefault();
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
          event.preventDefault();
          selection.setBlockRange(func(selection.getBlockRange()));
        }
      } else {
        const func = bindings.getInline(event.key, modifiers);
        if (func) {
          event.preventDefault();
          selection.setInlineRange(func(selection.getInlineRange()));
        }
      }
    }
  }
});

// Let the default search box event handlers work.

const search = document.querySelector("#search");
const output = document.querySelector("#output");
const stop = (event) => event.stopPropagation();

search.addEventListener("compositionstart", stop);
search.addEventListener("compositionend", stop);
search.addEventListener("beforeinput", stop);
search.addEventListener("focusout", stop);
search.addEventListener("focusin", stop);
search.addEventListener("cut", stop);
search.addEventListener("copy", stop);
search.addEventListener("paste", stop);

search.addEventListener("keydown", (event) => {
  if (!event.key.match(/F\d/)) {
    event.stopPropagation();
  }
});

function searchResult([key, score]) {
  const item = document.createElement("li");
  const text = document.createTextNode(key);
  item.appendChild(text);
  item.addEventListener("click", (_) => {
    storage.get(key, (note) => {
      Note.load(document, note);
    });
  });
  return item;
}

function setOutput(results) {
  results.sort((a, b) => b[1] - a[1]);

  output.firstElementChild.replaceChildren();
  results.slice(0, 10).forEach((result) => {
    output.firstElementChild.appendChild(searchResult(result));
  });
}

search.addEventListener("input", (event) => {
  const all = new Map();
  event.target.value.split(/\s+/).forEach((word) => {
    storage.search(word.toLowerCase(), (results) => {
      results.forEach((result) => {
        if (all.has(result.key)) {
          all.set(result.key, result.score + all.get(result.key));
        } else {
          all.set(result.key, result.score);
        }
      });
      setOutput([...all]);
    });
  });
});

// TODO: remember the last selection and return it? Somehow?
function load(index) {
  if (output.firstElementChild.children[index]) {
    output.firstElementChild.children[index].dispatchEvent(new Event("click"));
    event.preventDefault();
  }
  event.stopPropagation();
}

// Bind all key event handlers.

const bindings = new Bindings();

bindings.setBlock("Enter", ALT, (range) => editor.createChild(range));
bindings.setBlock("Enter", META, (range) => editor.createSibling(range));

bindings.setBlock("Backspace", NONE, (range) => editor.deleteBlock(range));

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

bindings.setBlock("F1", NONE, (_) => load(0));
bindings.setBlock("F2", NONE, (_) => load(1));
bindings.setBlock("F3", NONE, (_) => load(2));
bindings.setBlock("F4", NONE, (_) => load(3));
bindings.setBlock("F5", NONE, (_) => load(4));
bindings.setBlock("F6", NONE, (_) => load(5));
bindings.setBlock("F7", NONE, (_) => load(6));
bindings.setBlock("F8", NONE, (_) => load(7));
bindings.setBlock("F9", NONE, (_) => load(8));

const storage = new Storage();
Note.parser = new DOMParser();

function add(name) {
  globalThis.fetch(name)
    .then((response) => response.text())
    .then((html) => storage.put(new Note(html)));
}

[0, 1, 2].forEach((i) => {
  [0, 1, 2].forEach((j) => {
    [0, 1, 2].forEach((k) => {
      add(`etc/note-K${i}-S${j}-M${k}.html`);
    });
  });
});

add("etc/constitution.html");
add("etc/gatsby.html");
add("etc/test.html");

const main = document.querySelector("main");
main.replaceWith(normalizeNode(main));

let blockMode = true;

const editor = new Editor(document);
const selection = new Selection(document);
