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
import { Drag } from "./drag.js";

export class Controller {
  constructor(document, bindings, selection, editor, data, tools) {
    this.document = document;
    this.bindings = bindings;
    this.selection = selection;
    this.editor = editor;
    this.data = data;
    this.tools = tools;

    this.blockItems = new Set();
    this.inlineItems = new Set();

    this.mode = true;
    this.modifiers = 0;

    this.drag = undefined;
    this.clientX = undefined;
    this.clientY = undefined;
    this.pointerId = undefined;

    this.#setup(document, bindings, selection, editor, tools, data);
    this.#disableItems();
  }

  // Activate the editable at the given range. Focus it as needed.
  toInlineMode(range, focus) {
    if (range) {
      const editable = isEditable(range.at.reference)
        ? range.at.reference
        : range.at.reference.querySelector(editableSelector);

      this.selection.enterEditable(editable);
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

      this.selection.leaveEditable(editable, select);
      this.mode = true;
      this.#disableItems();

      this.data.storeAsync();

      if (blur && editable.blur) {
        editable.blur();
      }
    }
  }

  toPreviousState(element, range, mode) {
    console.log(`previous ${element} ${range} ${mode}`);
    element.focus();
    if (mode) {
      this.selection.setBlockRange(range);
    } else {
      this.selection.setInlineRange(range);
    }
    this.mode = mode;
  }

  // checkFooter() {
  //   const footer = this.document.querySelector("footer");
  //   const element = this.selection.getInlineElement();
  //   const range = this.selection.getInlineRange();

  //   if (footer && element && element.tagName === "A") {
  //     this.tools.attribute.showEditor(element, range);
  //   } else {
  //     this.tools.attribute.hideEditor(element);
  //   }
  // }

  #setup(document, bindings, selection, editor, tools, data) {
    document.addEventListener("beforeinput", this);
    document.addEventListener("click", this);
    document.addEventListener("compositionend", this);
    document.addEventListener("compositionstart", this);
    document.addEventListener("copy", this);
    document.addEventListener("cut", this);
    document.addEventListener("dragenter", this);
    document.addEventListener("dragover", this);
    document.addEventListener("focusin", this);
    document.addEventListener("focusout", this);
    document.addEventListener("input", this);
    document.addEventListener("keydown", this);
    document.addEventListener("mousedown", this);
    document.addEventListener("paste", this);
    document.addEventListener("pointercancel", this);
    document.addEventListener("pointerdown", this);
    document.addEventListener("pointermove", this);
    document.addEventListener("pointerup", this);
    document.addEventListener("submit", this);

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

    bindings.setAll("e", META, (range, _) => {
      return tools.attribute.enter(range, () => {
        this.toInlineMode(range, true);
      });
    });
    bindings.setAll("s", META, (range, _) => {
      return tools.search.enter(range);
    });

    bindings.setBlock("F1", NONE, (_) => tools.search.select(0));
    bindings.setBlock("F2", NONE, (_) => tools.search.select(1));
    bindings.setBlock("F3", NONE, (_) => tools.search.select(2));
    bindings.setBlock("F4", NONE, (_) => tools.search.select(3));
    bindings.setBlock("F5", NONE, (_) => tools.search.select(4));
    bindings.setBlock("F6", NONE, (_) => tools.search.select(5));
    bindings.setBlock("F7", NONE, (_) => tools.search.select(6));
    bindings.setBlock("F8", NONE, (_) => tools.search.select(7));
    bindings.setBlock("F9", NONE, (_) => tools.search.select(8));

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
    if (this.tools.search.handlesEvent(event)) {
      this.tools.search.handleEvent(event);
    } else if (this.tools.attribute.handlesEvent(event)) {
      this.tools.attribute.handleEvent(event);
    } else {
      switch (event.type) {
        case "beforeinput":
          this.beforeinput(event);
          break;
        case "click":
          this.click(event);
          break;
        case "compositionend":
          this.compositionend(event);
          break;
        case "compositionstart":
          this.compositionstart(event);
          break;
        case "copy":
          this.copy(event);
          break;
        case "cut":
          this.cut(event);
          break;
        case "dragover":
          this.dragover(event);
          break;
        case "drop":
          this.drop(event);
          break;
        case "focusin":
          this.focusin(event);
          break;
        case "focusout":
          this.focusout(event);
          break;
        case "keydown":
          this.keydown(event);
          break;
        case "mousedown":
          this.mousedown(event);
          break;
        case "paste":
          this.paste(event);
          break;
        case "pointercancel":
          this.pointercancel(event);
          break;
        case "pointerdown":
          this.pointerdown(event);
          break;
        case "pointermove":
          this.pointermove(event);
          break;
        case "pointerup":
          this.pointerup(event);
          break;
        case "select":
          this.select(event);
          break;
      }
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
      event.preventDefault();
      this.selection.setBlockRange(
        this.editor
          .cutBlock(this.selection.getBlockRange(), event.clipboardData),
      );
      this.data.storeAsync();
    }
  }

  copy(event) {
    if (this.mode) {
      event.preventDefault();
      this.selection.setBlockRange(
        this.editor
          .copyBlock(this.selection.getBlockRange(), event.clipboardData),
      );
    }
  }

  paste(event) {
    if (this.mode) {
      event.preventDefault();
      this.selection.setBlockRange(
        this.editor
          .pasteBlock(this.selection.getBlockRange(), event.clipboardData)
          ?.collapse(),
      );
      this.data.storeAsync();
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
    // TODO: Don't allow a menu to remove focus from an editable.
    if (
      event.target.classList.contains("menu-title") ||
      event.target.classList.contains("menu-item")
    ) {
      event.preventDefault();
    }
  }

  click(event) {
    if (isInMain(event.target)) {
      if (event.target.tagName === "A") {
        return;
      } else if (event.target.classList.contains("editable")) {
        this.toInlineMode(Range.over(event.target));
      }
    }
  }

  pointerdown(event) {
    if (!this.pointerId) {
      this.pointerId = event.pointerId;
      this.clientX = event.clientX;
      this.clientY = event.clientY;
    }
  }

  pointermove(event) {
    if (event.pointerId === this.pointerId) {
      if (this.drag) {
        this.drag.move(event);
      } else {
        const target = event.target.closest(selectableSelector);
        if (target?.tagName !== rootTag) {
          const dX = event.clientX - this.clientX;
          const dY = event.clientY - this.clientY;
          const r = Math.sqrt(dX * dX + dY * dY);

          if (r > 5) {
            this.drag = new Drag(
              this.document,
              this.editor,
              this.clientX,
              this.clientY,
              target,
            );
            event.target.setPointerCapture(event.pointerId);
          }
        }
      }
    }
  }

  pointerup(event) {
    if (event.pointerId === this.pointerId) {
      if (this.drag) {
        this.drag.end();
        this.drag = undefined;

        event.target.releasePointerCapture(event.pointerId);
        this.data.storeAsync();
        event.preventDefault();
      }
    }
    this.pointerId = undefined;
  }

  pointercancel(event) {
    if (event.pointerId === this.pointerId) {
      if (this.drag) {
        this.drag.cancel();
        this.drag = undefined;

        event.target.releasePointerCapture(event.pointerId);
        this.data.storeAsync();
      }
    }
    this.pointerId = undefined;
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
