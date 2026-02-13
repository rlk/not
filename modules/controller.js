// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import {
  editableSelector,
  isEditable,
  isInMain,
  rootTag,
  selectableSelector,
} from "./document.js";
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

    this.blockItems = new Set();
    this.inlineItems = new Set();

    this.mode = true;
    this.modifiers = 0;

    this.dragging = false;
    this.dragOrig = undefined;
    this.dragCopy = undefined;
    this.dragCount = 0;
    this.dragRange = undefined;
    this.startX = undefined;
    this.startY = undefined;

    this.#setup(document, bindings, selection, editor, data);
    this.#disableItems();
  }

  // Activate the editable at the given range. Focus it as needed.
  toInlineMode(range, focus) {
    if (range) {
      const editable = isEditable(range.at.reference)
        ? range.at.reference
        : range.at.reference.querySelector(editableSelector);

      this.selection.toInlineMode(editable);
      this.mode = false;
      this.#disableItems();

      if (focus && editable.focus) {
        editable.focus();
      }
    }
  }

  // Deactivate the editable at the given range. Blur or select it as needed.
  toBlockMode(range, blur, select) {
    if (range) {
      const editable = isEditable(range.at.toElement())
        ? range.at.toElement()
        : range.at.toElement().closest(editableSelector);

      this.selection.toBlockMode(editable, select);
      this.mode = true;
      this.#disableItems();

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
    document.addEventListener("pointerdown", this);
    document.addEventListener("pointermove", this);
    document.addEventListener("pointerup", this);

    bindings.setAll("Enter", META, (range, mode) => {
      return this.toInlineMode(editor.createSibling(range, mode));
    });
    bindings.setAll("Enter", ALT, (range, mode) => {
      return this.toInlineMode(editor.createChild(range, mode));
    });
    bindings.setAll("Enter", META + SHIFT, (range, mode) => {
      const result = editor.createSibling(range, mode);
      return mode ? result : range;
    });
    bindings.setAll("Enter", ALT + SHIFT, (range, mode) => {
      const result = editor.createChild(range, mode);
      return mode ? result : range;
    });

    bindings.setBlock("Backspace", NONE, (range, _) => {
      if (range.at.reference.tagName === rootTag) {
        data.deleteAsync();
        return range;
      } else {
        return editor.deleteBlock(range);
      }
    });

    bindings.setAll("1", META + SHIFT, (range, mode) => {
      return editor.heading(range, mode);
    });
    bindings.setAll("2", META + SHIFT, (range, mode) => {
      return editor.paragraph(range, mode);
    });
    bindings.setAll("6", META + SHIFT, (range, mode) => {
      return editor.table(range, false, mode);
    });
    bindings.setAll("7", META + SHIFT, (range, mode) => {
      return editor.ordered(range, false, mode);
    });
    bindings.setAll("8", META + SHIFT, (range, mode) => {
      return editor.unordered(range, false, mode);
    });
    bindings.setAll("0", META + SHIFT, (range, mode) => {
      return editor.flat(range, false, mode);
    });
    bindings.setAll("ﬂ", META + SHIFT, (range, mode) => {
      return editor.table(range, true, mode);
    });
    bindings.setAll("‡", META + ALT + SHIFT, (range, mode) => {
      return editor.ordered(range, true, mode);
    });
    bindings.setAll("°", META + ALT + SHIFT, (range, mode) => {
      return editor.unordered(range, true, mode);
    });
    bindings.setAll("‚", META + ALT + SHIFT, (range, mode) => {
      return editor.flat(range, true, mode);
    });

    bindings.setInline("k", META, (range, mode) => {
      return editor.a(range, mode);
    });
    bindings.setInline("h", META, (range, mode) => {
      return editor.em(range, mode);
    });
    bindings.setInline("b", META, (range, mode) => {
      return editor.b(range, mode);
    });
    bindings.setInline("i", META, (range, mode) => {
      return editor.i(range, mode);
    });
    bindings.setInline("u", META, (range, mode) => {
      return editor.u(range, mode);
    });
    bindings.setInline("-", META, (range, mode) => {
      return editor.s(range, mode);
    });
    bindings.setInline(",", META, (range, mode) => {
      return editor.sub(range, mode);
    });
    bindings.setInline("'", META, (range, mode) => {
      return editor.sup(range, mode);
    });
    bindings.setInline(".", META, (range, mode) => {
      return editor.code(range, mode);
    });

    bindings.setBlock("Enter", NONE, (range) => {
      return this.toInlineMode(range, true);
    });
    bindings.setInline("Enter", NONE, (range) => {
      return this.toBlockMode(range, true, false);
    });
    bindings.setInline("Enter", SHIFT, (range) => {
      return this.toBlockMode(range, true, true);
    });
    bindings.setInline("Escape", NONE, (range) => {
      return this.toBlockMode(range, true, false);
    });

    bindings.setBlock(" ", NONE, (range, _) => {
      return selection.center(range);
    });

    bindings.setBlock("ArrowUp", NONE, (range, _) => {
      return selection.moveUp(range);
    });
    bindings.setBlock("ArrowDown", NONE, (range, _) => {
      return selection.moveDown(range);
    });
    bindings.setBlock("ArrowLeft", NONE, (range, _) => {
      return selection.moveLeft(range);
    });
    bindings.setBlock("ArrowRight", NONE, (range, _) => {
      return selection.moveRight(range);
    });

    bindings.setBlock("ArrowUp", SHIFT, (range, _) => {
      return selection.selectUp(range);
    });
    bindings.setBlock("ArrowDown", SHIFT, (range, _) => {
      return selection.selectDown(range);
    });
    bindings.setBlock("ArrowLeft", SHIFT, (range, _) => {
      return selection.selectLeft(range);
    });
    bindings.setBlock("ArrowRight", SHIFT, (range, _) => {
      return selection.selectRight(range);
    });

    bindings.setBlock("ArrowUp", ALT, (range, _) => {
      return selection.moveUp(range, true);
    });
    bindings.setBlock("ArrowDown", ALT, (range, _) => {
      return selection.moveDown(range, true);
    });
    bindings.setBlock("ArrowLeft", ALT, (range, _) => {
      return selection.moveLeft(range, true);
    });
    bindings.setBlock("ArrowRight", ALT, (range, _) => {
      return selection.moveRight(range, true);
    });

    bindings.setBlock("ArrowUp", META, (range, _) => {
      return editor.moveUp(range);
    });
    bindings.setBlock("ArrowDown", META, (range, _) => {
      return editor.moveDown(range);
    });
    bindings.setBlock("ArrowLeft", META, (range, _) => {
      return editor.moveLeft(range);
    });
    bindings.setBlock("ArrowRight", META, (range, _) => {
      return editor.moveRight(range);
    });

    bindings.setBlock("Home", NONE, (range, _) => {
      return selection.moveHome(range);
    });
    bindings.setBlock("End", NONE, (range, _) => {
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

    this.blockItems.add(
      addMenuItem(edit, "Delete", "⌫", NONE, () => {
        this.activateBinding("Backspace", NONE);
      }),
    );

    const go = createMenu(document, "Go");

    this.blockItems.add(
      addMenuItem(go, "Next", "↓", NONE, () => {
        this.activateBinding("ArrowDown", NONE);
      }),
    );
    this.blockItems.add(
      addMenuItem(go, "Previous", "↑", NONE, () => {
        this.activateBinding("ArrowUp", NONE);
      }),
    );
    this.blockItems.add(
      addMenuItem(go, "Parent", "↖", NONE, () => {
        this.activateBinding("Home", NONE);
      }),
    );
    this.blockItems.add(
      addMenuItem(go, "Last Child", "↘", NONE, () => {
        this.activateBinding("End", NONE);
      }),
    );

    addMenuRule(go);

    this.blockItems.add(
      addMenuItem(go, "Next Sibling", "→", ALT, () => {
        this.activateBinding("ArrowRight", ALT);
      }),
    );
    this.blockItems.add(
      addMenuItem(go, "Previous Sibling", "←", ALT, () => {
        this.activateBinding("ArrowLeft", ALT);
      }),
    );
    this.blockItems.add(
      addMenuItem(go, "Next Cousin", "↓", ALT, () => {
        this.activateBinding("ArrowDown", ALT);
      }),
    );
    this.blockItems.add(
      addMenuItem(go, "Previous Cousin", "↑", ALT, () => {
        this.activateBinding("ArrowUp", ALT);
      }),
    );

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

    this.inlineItems.add(
      addMenuItem(text, "Link", "K", META, () => {
        this.activateBinding("k", META);
      }),
    );

    addMenuRule(text);

    this.inlineItems.add(
      addMenuItem(text, "Highlight", "H", META, () => {
        this.activateBinding("h", META);
      }),
    );
    this.inlineItems.add(
      addMenuItem(text, "Bold", "B", META, () => {
        this.activateBinding("b", META);
      }),
    );
    this.inlineItems.add(
      addMenuItem(text, "Italic", "I", META, () => {
        this.activateBinding("i", META);
      }),
    );
    this.inlineItems.add(
      addMenuItem(text, "Underline", "U", META, () => {
        this.activateBinding("u", META);
      }),
    );
    this.inlineItems.add(
      addMenuItem(text, "Strikethrough", "-", META, () => {
        this.activateBinding("-", META);
      }),
    );
    this.inlineItems.add(
      addMenuItem(text, "Subscript", ",", META, () => {
        this.activateBinding(",", META);
      }),
    );
    this.inlineItems.add(
      addMenuItem(text, "Superscript", "'", META, () => {
        this.activateBinding("'", META);
      }),
    );
    this.inlineItems.add(
      addMenuItem(text, "Monospace", ".", META, () => {
        this.activateBinding("`", META);
      }),
    );
  }

  #disableItems() {
    if (this.mode) {
      this.blockItems.forEach((item) => {
        item.classList.remove("disabled");
      });
      this.inlineItems.forEach((item) => {
        item.classList.add("disabled");
      });
    } else {
      this.blockItems.forEach((item) => {
        item.classList.add("disabled");
      });
      this.inlineItems.forEach((item) => {
        item.classList.remove("disabled");
      });
    }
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
      case "pointerdown":
        return this.pointerdown(event);
      case "pointermove":
        return this.pointermove(event);
      case "pointerup":
        return this.pointerup(event);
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
    this.toInlineMode(Range.over(event.target), false);
  }

  focusout(event) {
    this.toBlockMode(Range.over(event.target), false, false);
  }

  // Clipboard event interception in block mode.

  cut(event) {
    if (this.mode) {
      this.selection.setBlockRange(
        this.editor
          .cutBlock(this.selection.getBlockRange(), event.clipboardData),
      );
      this.data.storeAsync();
      event.preventDefault();
    }
  }

  copy(event) {
    if (this.mode) {
      this.selection.setBlockRange(
        this.editor
          .copyBlock(this.selection.getBlockRange(), event.clipboardData),
      );
      event.preventDefault();
    }
  }

  paste(event) {
    if (this.mode) {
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
        this.toInlineMode(Range.over(event.target));
      } else {
        this.document.activeElement.blur();
        this.selection.goTo(event.target, event.shiftKey);
        event.preventDefault();
      }
    }
  }

  pointerdown(event) {
    if (!event.target.classList.contains("editable")) {
      this.dragOrig = event.target.closest(selectableSelector);
      event.preventDefault();
    }

    if (this.dragOrig) {
      this.startX = event.clientX;
      this.startY = event.clientY;
      this.dragCount = 0;
      this.dragRange = false;
    }
  }

  pointermove(event) {
    if (this.dragOrig) {
      const dX = event.clientX - this.startX;
      const dY = event.clientY - this.startY;

      if (!this.dragging && Math.sqrt(dX * dX + dY * dY) > 5) {
        const rect = this.dragOrig.getBoundingClientRect();

        this.dragCopy = this.dragOrig.cloneNode(true);

        this.dragOrig.classList.add("dragOrig");
        this.dragCopy.classList.add("dragCopy");

        this.dragCopy.style.top = `${rect.top}px`;
        this.dragCopy.style.left = `${rect.left}px`;
        this.dragCopy.style.width = `${rect.width}px`;
        this.dragCopy.style.height = `${rect.height}px`;

        this.document.body.appendChild(this.dragCopy);
        this.dragging = true;
      }

      if (this.dragging) {
        if (this.dragRange) {
          this.editor.undo();
          this.dragRange = undefined;
        }

        this.dragCopy.style.transform = `translate(${dX}px, ${dY}px)`;

        const dist = (count) => {
          const range = this.editor.moveCount(Range.over(this.dragOrig), count);

          const orig = this.dragOrig.getBoundingClientRect();
          const copy = this.dragCopy.getBoundingClientRect();
          const dx = copy.x - orig.x;
          const dy = copy.y - orig.y;

          if (range) {
            this.editor.undo();
          }

          return Math.sqrt(dx * dx + dy * dy);
        };

        const tests = [
          this.dragCount - 3,
          this.dragCount - 2,
          this.dragCount - 1,
          this.dragCount,
          this.dragCount + 1,
          this.dragCount + 2,
          this.dragCount + 3,
        ];

        const [d, n] = tests
          .map((n) => [dist(n), n])
          .reduce(([a, m], [d, n]) => d < a ? [d, n] : [a, m], [dist(0), 0]);

        this.dragCount = n;
        this.dragRange = this.editor.moveCount(Range.over(this.dragOrig), this.dragCount);
      }
    }
  }

  pointerup(event) {
    event.preventDefault();

    if (this.dragOrig) {
      this.dragOrig.classList.remove("dragOrig");
    }
    if (this.dragCopy) {
      this.document.body.removeChild(this.dragCopy);
    }
    this.dragging = false;
    this.dragOrig = undefined;
    this.dragCopy = undefined;
    this.dragCount = 0;
    this.dragRange = undefined;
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
          if (command && command.getMode() === this.mode) {
            if (command.getMode()) {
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
          if (command && command.getMode() === this.mode) {
            if (command.getMode()) {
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
        try {
          if (this.mode) {
            const func = this.bindings.getBlock(key, modifiers);
            if (func) {
              this.selection.setBlockRange(
                func(this.selection.getBlockRange(), this.mode),
              );
              this.data.storeAsync();
              return true;
            }
          } else {
            const func = this.bindings.getInline(key, modifiers);
            if (func) {
              this.selection.setInlineRange(
                func(this.selection.getInlineRange(), this.mode),
              );
              return true;
            }
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
    return false;
  }
}
