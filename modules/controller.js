// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { editableSelector, isEditable, isInMain, rootTag } from "./document.js";
import { ALT, META, NONE, SHIFT } from "./bindings.js";
import { addMenuItem, addMenuRule, createMenu } from "./menu.js";
import { Range } from "./range.js";

export class Controller {
  constructor(document, bindings, selection, editor, data) {
    this.document = document;
    this.bindings = bindings;
    this.selection = selection;
    this.editor = editor;
    this.data = data;

    this.blockMode = true;
    this.modifiers = 0;

    this.#setup(document, bindings, selection, editor, data);
  }

  // Activate the editable at the given range. Focus it as needed.
  activate(range, focus) {
    if (range) {
      const editable = isEditable(range.at.reference)
        ? range.at.reference
        : range.at.reference.querySelector(editableSelector);

      this.selection.activate(editable);
      this.blockMode = false;

      if (focus && editable.focus) {
        editable.focus();
      }
    }
  }

  // Deactivate the editable at the given range. Blur or select it as needed.
  deactivate(range, blur, select) {
    if (range) {
      const editable = isEditable(range.at.toElement())
        ? range.at.toElement()
        : range.at.toElement().closest(editableSelector);

      this.selection.deactivate(editable, select);
      this.blockMode = true;

      this.data.storeAsync();

      if (blur && editable.blur) {
        editable.blur();
      }
    }
  }

  #setup(document, bindings, selection, editor, data) {
    document.addEventListener("dragenter", this);
    document.addEventListener("dragover", this);
    document.addEventListener("focusout", this);
    document.addEventListener("focusin", this);
    document.addEventListener("cut", this);
    document.addEventListener("copy", this);
    document.addEventListener("paste", this);
    document.addEventListener("compositionstart", this);
    document.addEventListener("compositionend", this);
    document.addEventListener("beforeinput", this);
    document.addEventListener("keydown", this);
    document.addEventListener("mousedown", this);
    document.addEventListener("click", this);

    bindings.setBlock("Enter", META, (range) => {
      return this.activate(editor.createSibling(range, true));
    });
    bindings.setBlock("Enter", ALT, (range) => {
      return this.activate(editor.createChild(range, true));
    });
    bindings.setBlock("Enter", META + SHIFT, (range) => {
      return editor.createSibling(range, true);
    });
    bindings.setBlock("Enter", ALT + SHIFT, (range) => {
      return editor.createChild(range, true);
    });

    bindings.setInline("Enter", META, (range) => {
      return this.activate(editor.createSibling(range, false));
    });
    bindings.setInline("Enter", ALT, (range) => {
      return this.activate(editor.createChild(range, false));
    });
    bindings.setInline("Enter", META + SHIFT, (range) => {
      editor.createSibling(range, false);
      return range;
    });
    bindings.setInline("Enter", ALT + SHIFT, (range) => {
      editor.createChild(range, false);
      return range;
    });

    bindings.setBlock("Backspace", NONE, (range) => {
      if (range.at.reference.tagName === rootTag) {
        data.deleteAsync();
        return range;
      } else {
        return editor.deleteBlock(range);
      }
    });

    bindings.setBlock("1", META + SHIFT, (range) => {
      return editor.heading(range);
    });
    bindings.setBlock("2", META + SHIFT, (range) => {
      return editor.paragraph(range);
    });
    bindings.setBlock("6", META + SHIFT, (range) => {
      return editor.table(range, false);
    });
    bindings.setBlock("7", META + SHIFT, (range) => {
      return editor.ordered(range, false);
    });
    bindings.setBlock("8", META + SHIFT, (range) => {
      return editor.unordered(range, false);
    });
    bindings.setBlock("0", META + SHIFT, (range) => {
      return editor.flat(range, false);
    });
    bindings.setBlock("ﬂ", META + SHIFT, (range) => {
      return editor.table(range, true);
    });
    bindings.setBlock("‡", META + ALT + SHIFT, (range) => {
      return editor.ordered(range, true);
    });
    bindings.setBlock("°", META + ALT + SHIFT, (range) => {
      return editor.unordered(range, true);
    });
    bindings.setBlock("‚", META + ALT + SHIFT, (range) => {
      return editor.flat(range, true);
    });

    bindings.setInline("k", META, (range) => {
      return editor.a(range);
    });
    bindings.setInline("h", META, (range) => {
      return editor.em(range);
    });
    bindings.setInline("b", META, (range) => {
      return editor.b(range);
    });
    bindings.setInline("i", META, (range) => {
      return editor.i(range);
    });
    bindings.setInline("u", META, (range) => {
      return editor.u(range);
    });
    bindings.setInline("-", META, (range) => {
      return editor.s(range);
    });
    bindings.setInline(",", META, (range) => {
      return editor.sub(range);
    });
    bindings.setInline("'", META, (range) => {
      return editor.sup(range);
    });
    bindings.setInline(".", META, (range) => {
      return editor.code(range);
    });

    bindings.setBlock("Enter", NONE, (range) => {
      return this.activate(range, true);
    });
    bindings.setInline("Enter", NONE, (range) => {
      return this.deactivate(range, true, false);
    });
    bindings.setInline("Enter", SHIFT, (range) => {
      return this.deactivate(range, true, true);
    });
    bindings.setInline("Escape", NONE, (range) => {
      return this.deactivate(range, true, false);
    });

    bindings.setBlock(" ", NONE, (range) => {
      return selection.center(range);
    });

    bindings.setBlock("ArrowUp", NONE, (range) => {
      return selection.moveUp(range);
    });
    bindings.setBlock("ArrowDown", NONE, (range) => {
      return selection.moveDown(range);
    });
    bindings.setBlock("ArrowLeft", NONE, (range) => {
      return selection.moveLeft(range);
    });
    bindings.setBlock("ArrowRight", NONE, (range) => {
      return selection.moveRight(range);
    });

    bindings.setBlock("ArrowUp", SHIFT, (range) => {
      return selection.selectUp(range);
    });
    bindings.setBlock("ArrowDown", SHIFT, (range) => {
      return selection.selectDown(range);
    });
    bindings.setBlock("ArrowLeft", SHIFT, (range) => {
      return selection.selectLeft(range);
    });
    bindings.setBlock("ArrowRight", SHIFT, (range) => {
      return selection.selectRight(range);
    });

    bindings.setBlock("ArrowUp", ALT, (range) => {
      return selection.moveUp(range, true);
    });
    bindings.setBlock("ArrowDown", ALT, (range) => {
      return selection.moveDown(range, true);
    });
    bindings.setBlock("ArrowLeft", ALT, (range) => {
      return selection.moveLeft(range, true);
    });
    bindings.setBlock("ArrowRight", ALT, (range) => {
      return selection.moveRight(range, true);
    });

    bindings.setBlock("Home", NONE, (range) => {
      return selection.moveHome(range);
    });
    bindings.setBlock("End", NONE, (range) => {
      return selection.moveEnd(range);
    });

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

    const edit = createMenu(document, "Edit");

    addMenuItem(edit, "Undo", "Z", META, () => {
      this.activateBinding("z", META);
    });
    addMenuItem(edit, "Redo", "Y", META, () => {
      this.activateBinding("y", META);
    });

    addMenuRule(edit);

    addMenuItem(edit, "Edit", "⏎", NONE, () => {
      this.activateBinding("Enter", NONE);
    });
    addMenuItem(edit, "New Sibling", "⏎", META, () => {
      this.activateBinding("Enter", META);
    });
    addMenuItem(edit, "New Child", "⏎", ALT, () => {
      this.activateBinding("Enter", ALT);
    });

    addMenuRule(edit);

    addMenuItem(edit, "Delete", "⌫", NONE, () => {
      this.activateBinding("Backspace", NONE);
    });

    const go = createMenu(document, "Go");

    addMenuItem(go, "Next", "↓", NONE, () => {
      this.activateBinding("ArrowDown", NONE);
    });
    addMenuItem(go, "Previous", "↑", NONE, () => {
      this.activateBinding("ArrowUp", NONE);
    });
    addMenuItem(go, "Parent", "↖", NONE, () => {
      this.activateBinding("Home", NONE);
    });
    addMenuItem(go, "Last Child", "↘", NONE, () => {
      this.activateBinding("End", NONE);
    });

    addMenuRule(go);

    addMenuItem(go, "Next Sibling", "→", ALT, () => {
      this.activateBinding("ArrowRight", ALT);
    });
    addMenuItem(go, "Previous Sibling", "←", ALT, () => {
      this.activateBinding("ArrowLeft", ALT);
    });
    addMenuItem(go, "Next Cousin", "↓", ALT, () => {
      this.activateBinding("ArrowDown", ALT);
    });
    addMenuItem(go, "Previous Cousin", "↑", ALT, () => {
      this.activateBinding("ArrowUp", ALT);
    });

    const format = createMenu(document, "Format");

    addMenuItem(format, "Heading", "1", META + SHIFT, () => {
      this.activateBinding("1", META + SHIFT);
    });
    addMenuItem(format, "Paragraph", "2", META + SHIFT, () => {
      this.activateBinding("2", META + SHIFT);
    });

    addMenuRule(format);

    addMenuItem(format, "Table", "6", META + SHIFT, () => {
      this.activateBinding("6", META + SHIFT);
    });
    addMenuItem(format, "Numbered List", "7", META + SHIFT, () => {
      this.activateBinding("7", META + SHIFT);
    });
    addMenuItem(format, "Bulleted List", "8", META + SHIFT, () => {
      this.activateBinding("8", META + SHIFT);
    });
    addMenuItem(format, "Flat", "0", META + SHIFT, () => {
      this.activateBinding("0", META + SHIFT);
    });

    const text = createMenu(document, "Text");

    addMenuItem(text, "Link", "K", META, () => {
      this.activateBinding("k", META);
    });

    addMenuRule(text);

    addMenuItem(text, "Highlight", "H", META, () => {
      this.activateBinding("h", META);
    });
    addMenuItem(text, "Bold", "B", META, () => {
      this.activateBinding("b", META);
    });
    addMenuItem(text, "Italic", "I", META, () => {
      this.activateBinding("i", META);
    });
    addMenuItem(text, "Underline", "U", META, () => {
      this.activateBinding("u", META);
    });
    addMenuItem(text, "Strikethrough", "-", META, () => {
      this.activateBinding("-", META);
    });
    addMenuItem(text, "Subscript", ",", META, () => {
      this.activateBinding(",", META);
    });
    addMenuItem(text, "Superscript", "'", META, () => {
      this.activateBinding("'", META);
    });
    addMenuItem(text, "Monospace", ".", META, () => {
      this.activateBinding("`", META);
    });
  }

  handleEvent(event) {
    switch (event.type) {
      case "dragover":
        return this.dragover(event);
      case "drop":
        return this.drop(event);
      case "focusout":
        return this.focusout(event);
      case "focusin":
        return this.focusin(event);
      case "cut":
        return this.cut(event);
      case "copy":
        return this.copy(event);
      case "paste":
        return this.paste(event);
      case "compositionstart":
        return this.compositionstart(event);
      case "compositionend":
        return this.compositionend(event);
      case "beforeinput":
        return this.beforeinput(event);
      case "keydown":
        return this.keydown(event);
      case "mousedown":
        return this.mousedown(event);
      case "click":
        return this.click(event);
      case "select":
        return this.select(event);
    }
  }

  // Drag-and-drop is prevented, as the position of the drop target can't be
  // reliably inferred cross-browser.

  dragover(event) {
    event.preventDefault();
  }

  drop(event) {
    event.preventDefault();
  }

  // Focus change transitions between inline and block mode.

  focusin(event) {
    this.activate(Range.over(event.target), false);
  }

  focusout(event) {
    this.deactivate(Range.over(event.target), false, false);
  }

  // Clipboard event interception in block mode.

  cut(event) {
    if (this.blockMode) {
      this.selection.setBlockRange(
        this.editor
          .cutBlock(this.selection.getBlockRange(), event.clipboardData),
      );
      this.data.storeAsync();
      event.preventDefault();
    }
  }

  copy(event) {
    if (this.blockMode) {
      this.selection.setBlockRange(
        this.editor
          .copyBlock(this.selection.getBlockRange(), event.clipboardData),
      );
      event.preventDefault();
    }
  }

  paste(event) {
    if (this.blockMode) {
      this.selection.setBlockRange(
        this.editor
          .pasteBlock(this.selection.getBlockRange(), event.clipboardData)
          ?.collapse(),
      );
      this.data.storeAsync();
      event.preventDefault();
    }
  }

  // insertCompositionText is not cancelable, so we can't intercept it and
  // add it to the undo stack. It's going to hit the DOM, so just let it.
  // When it starts, grab the text node contents. When it ends, put it back.
  // Then do the insert.

  compositionstart(_) {
    this.compositionSession = true;
    this.compositionRange = this.selection.getInlineRange();
    this.compositionValue = this.compositionRange.to.container.nodeValue;
  }

  compositionend(event) {
    if (this.compositionValue) {
      this.compositionRange.to.container.nodeValue = this.compositionValue;
      this.selection.setInlinePoint(
        this.editor.insert(this.compositionRange, event.data).to,
      );
    }
    this.compositionSession = false;
    this.compositionValue = undefined;
  }

  // Intercept all insert and delete events and add them to the undo stack.
  // All input (except insertCompositionText) is cancelled, so any input type
  // not handled here is effectively disabled.

  beforeinput(event) {
    const documentSelection = this.document.getSelection();
    switch (event.inputType) {
      case "insertCompositionText": {
        return;
      }
      case "insertFromPaste": {
        const data = event.dataTransfer?.getData("text") || event.data;
        this.selection.setInlinePoint(
          this.editor.insert(this.selection.getInlineRange(), data).to,
        );
        break;
      }
      case "insertReplacementText":
      case "insertText": {
        const data = event.data;
        this.selection.setInlinePoint(
          this.editor.insert(this.selection.getInlineRange(), data).to,
        );
        break;
      }
      case "deleteByCut":
      case "deleteContent": {
        this.selection.setInlineRange(
          this.editor.delete(this.selection.getInlineRange()),
        );
        break;
      }
      case "deleteContentBackward": {
        if (documentSelection.isCollapsed) {
          documentSelection.modify("extend", "backward", "character");
        }
        this.selection.setInlineRange(
          this.editor.delete(this.selection.getInlineRange()),
        );
        break;
      }
      case "deleteContentForward": {
        if (documentSelection.isCollapsed) {
          documentSelection.modify("extend", "forward", "character");
        }
        this.selection.setInlineRange(
          this.editor.delete(this.selection.getInlineRange()),
        );
        break;
      }
      case "deleteWordBackward": {
        documentSelection.modify("extend", "backward", "word");
        this.selection.setInlineRange(
          this.editor.delete(this.selection.getInlineRange()),
        );
        break;
      }
      case "deleteWordForward": {
        documentSelection.modify("extend", "forward", "word");
        this.selection.setInlineRange(
          this.editor.delete(this.selection.getInlineRange()),
        );
        break;
      }
      case "deleteHardLineBackward":
      case "deleteSoftLineBackward": {
        documentSelection.modify("extend", "backward", "lineboundary");
        this.selection.setInlineRange(
          this.editor.delete(this.selection.getInlineRange()),
        );
        break;
      }
      case "deleteHardLineForward":
      case "deleteSoftLineForward": {
        documentSelection.modify("extend", "forward", "lineboundary");
        this.selection.setInlineRange(
          this.editor.delete(this.selection.getInlineRange()),
        );
        break;
      }
    }
    event.preventDefault();
  }

  keydown(event) {
    this.modifiers = //
      (event.altKey ? ALT : 0) +
      (event.metaKey ? META : 0) +
      (event.shiftKey ? SHIFT : 0);

    if (!this.compositionSession) {
      if (this.activateBinding(event.key, this.modifiers)) {
        event.preventDefault();
      }
    }
  }

  mousedown(event) {
    // Don't allow a menu to remove focus from an editable.
    if (
      event.target.classList.contains("menu-title") ||
      event.target.classList.contains("menu-item")
    ) {
      event.preventDefault();
    }
  }

  click(event) {
    if (isInMain(event.target)) {
      if (event.target.classList.contains("editable")) {
        this.activate(Range.over(event.target));
      } else {
        this.document.activeElement.blur();
        this.selection.goTo(event.target, event.shiftKey);
        event.preventDefault();
      }
    }
  }

  // A CustomEvent that sets the offsets of the current Selection Range.
  select(event) {
    this.selection.setInlineOffsets(event.detail.start, event.detail.end);
  }

  activateBinding(key, modifiers) {
    switch (key) {
      case "z": {
        if (modifiers & META) {
          const command = this.editor.undo();
          if (command) {
            if (command.isBlockMode()) {
              this.selection.setBlockRange(command.getUndoRange());
            } else {
              this.selection.setInlineRange(command.getUndoRange());
            }
          }
          this.data.storeAsync();
          return true;
        }
        break;
      }

      case "y": {
        if (modifiers & META) {
          const command = this.editor.redo();
          if (command) {
            if (command.isBlockMode()) {
              this.selection.setBlockRange(command.getRedoRange());
            } else {
              this.selection.setInlineRange(command.getRedoRange());
            }
          }
          this.data.storeAsync();
          return true;
        }
        break;
      }

      default: {
        if (this.blockMode) {
          const func = this.bindings.getBlock(key, modifiers);
          if (func) {
            try {
              this.selection.setBlockRange(
                func(this.selection.getBlockRange()),
              );
              this.data.storeAsync();
            } catch (e) {
              console.error(e);
            }
            return true;
          }
        } else {
          const func = this.bindings.getInline(key, modifiers);
          if (func) {
            try {
              this.selection.setInlineRange(
                func(this.selection.getInlineRange()),
              );
            } catch (e) {
              console.error(e);
            }
            return true;
          }
        }
      }
    }
    return false;
  }
}
