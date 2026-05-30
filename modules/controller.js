// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { ALT, META, NONE, SHIFT } from "./bindings.js";
import {
  editableSelector,
  isInMain,
  rootTag,
  selectableSelector,
} from "./document.js";
import { Drag } from "./drag.js";
import { addMenuItem, addMenuRule, createMenu } from "./menu.js";

const contenteditable = "plaintext-only";

export class Controller {
  constructor(
    document,
    bindings,
    selection,
    editor,
    file,
    data,
    calculator,
    tools,
  ) {
    this.document = document;
    this.bindings = bindings;
    this.selection = selection;
    this.editor = editor;
    this.file = file;
    this.data = data;
    this.calculator = calculator;
    this.tools = tools;

    this.blockItems = new Set();
    this.inlineItems = new Set();

    this.mode = true;
    this.modifiers = 0;
    this.verbose = true;

    this.drag = undefined;
    this.clientX = undefined;
    this.clientY = undefined;
    this.pointerId = undefined;

    this.#setup(document, bindings, selection, editor, file, data, tools);
    this.#disableItems();

    this.checkPointPromise = Promise.resolve();
  }

  // Enter the given editable.
  toInlineMode(editable) {
    if (editable) {
      this.selection.enterEditable(editable);
      this.mode = false;
      this.#disableItems();
    }
  }

  // Leave the given editable.
  toBlockMode(editable, select) {
    if (editable) {
      this.selection.leaveEditable(editable, select);
      this.mode = true;
      this.#disableItems();
      this.checkPoint();
    }
  }

  focusEditableWithin(range) {
    const editable = //
      range.at.toElement().querySelector(editableSelector) ||
      range.at.toElement().closest(editableSelector);

    editable.setAttribute("contenteditable", contenteditable);
    editable.focus();

    if (range.at.isInText() || range.to.isInText()) {
      this.selection.setInlineRange(range);
    }
  }

  blurActiveElement() {
    const editable = this.document.activeElement;
    editable.blur();
  }

  #setup(document, bindings, selection, editor, file, data, tools) {
    document.addEventListener("beforeinput", this);
    document.addEventListener("click", this);
    document.addEventListener("compositionend", this);
    document.addEventListener("compositionstart", this);
    document.addEventListener("copy", this);
    document.addEventListener("cut", this);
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
    document.addEventListener("selectionchange", this);
    document.addEventListener("submit", this);

    bindings.setBlock("Enter", NONE, (range) => {
      this.focusEditableWithin(range);
    });
    bindings.setInline("Enter", NONE, (_) => {
      this.blurActiveElement();
    });
    bindings.setInline("Escape", NONE, (_) => {
      this.blurActiveElement();
    });

    bindings.setBlock("Enter", META, (range, _) => {
      this.focusEditableWithin(editor.createSibling(range, true));
    });
    bindings.setBlock("Enter", ALT, (range, _) => {
      this.focusEditableWithin(editor.createChild(range, true));
    });
    bindings.setBlock("Enter", META + ALT, (range, _) => {
      this.focusEditableWithin(editor.createBefore(range, true));
    });
    bindings.setBlock("Enter", META + SHIFT, (range, _) => {
      return editor.createSibling(range, true);
    });
    bindings.setBlock("Enter", ALT + SHIFT, (range, _) => {
      return editor.createChild(range, true);
    });
    bindings.setBlock("Enter", META + ALT + SHIFT, (range, _) => {
      return editor.createBefore(range, true);
    });

    bindings.setBlock("Backspace", NONE, async (range) => {
      if (range.at.reference.tagName === rootTag) {
        await data.delete();
      } else {
        return editor.deleteBlock(range);
      }
    });

    bindings.setBlock("¡", META + ALT, (range, mode) => {
      return editor.heading(range, mode);
    });
    bindings.setBlock("™", META + ALT, (range, mode) => {
      return editor.paragraph(range, mode);
    });
    bindings.setAll("∞", META + ALT, (range, mode) => {
      return editor.toggle(range, mode);
    });
    bindings.setAll("§", META + ALT, (range, mode) => {
      return editor.table(range, mode, false);
    });
    bindings.setAll("¶", META + ALT, (range, mode) => {
      return editor.ordered(range, mode, false);
    });
    bindings.setAll("•", META + ALT, (range, mode) => {
      return editor.unordered(range, mode, false);
    });
    bindings.setAll("º", META + ALT, (range, mode) => {
      return editor.flat(range, mode, false);
    });
    bindings.setAll("‡", META + ALT + SHIFT, (range, mode) => {
      return editor.ordered(range, mode, true);
    });
    bindings.setAll("°", META + ALT + SHIFT, (range, mode) => {
      return editor.unordered(range, mode, true);
    });
    bindings.setAll("‚", META + ALT + SHIFT, (range, mode) => {
      return editor.flat(range, mode, true);
    });

    bindings.setInline("k", META, (range, mode) => {
      return editor.a(range, mode);
    });
    bindings.setInline("m", META, (range, mode) => {
      return editor.output(range, mode);
    });
    bindings.setInline("h", META, (range, mode) => {
      return editor.mark(range, mode);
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
    bindings.setBlock("PageUp", NONE, (range, _) => {
      return selection.movePrevious(range);
    });
    bindings.setBlock("PageDown", NONE, (range, _) => {
      return selection.moveNext(range);
    });
    bindings.setBlock("Home", NONE, (range, _) => {
      return selection.moveFirst(range);
    });
    bindings.setBlock("End", NONE, (range, _) => {
      return selection.moveLast(range);
    });
    bindings.setInline("Home", NONE, (range, _) => {
      return selection.moveBeginning(range);
    });
    bindings.setInline("End", NONE, (range, _) => {
      return selection.moveEnd(range);
    });

    bindings.setBlock("ArrowUp", SHIFT, (range, _) => {
      return selection.extendPrevious(range);
    });
    bindings.setBlock("ArrowDown", SHIFT, (range, _) => {
      return selection.extendNext(range);
    });
    bindings.setBlock("PageUp", SHIFT, (range, _) => {
      return selection.extendPrevious(range);
    });
    bindings.setBlock("PageDown", SHIFT, (range, _) => {
      return selection.extendNext(range);
    });
    bindings.setBlock("Home", SHIFT, (range, _) => {
      return selection.extendFirst(range);
    });
    bindings.setBlock("End", SHIFT, (range, _) => {
      return selection.extendLast(range);
    });

    bindings.setBlock("ArrowUp", META, (range, _) => {
      return editor.moveUp(range);
    });
    bindings.setBlock("ArrowDown", META, (range, _) => {
      return editor.moveDown(range);
    });
    bindings.setBlock("PageUp", META, (range, _) => {
      return editor.movePrevious(range);
    });
    bindings.setBlock("PageDown", META, (range, _) => {
      return editor.moveNext(range);
    });

    bindings.setAll("F1", META, (_) => {
      globalThis.location.href = "settings";
    });
    bindings.setAll("F2", META, (_) => {
      console.clear();
    });
    bindings.setAll("F10", META, async (range) => {
      const text = await data.exportOne();
      file.write(text, file.name(new Date()));
      return range;
    });
    bindings.setAll("F11", META, async (range) => {
      const text = await data.exportAll();
      file.write(text, file.name(new Date()));
      return range;
    });
    bindings.setAll("F12", META, async (range) => {
      const text = await file.read();
      await data.importAll(text);
      return range;
    });

    bindings.setInline("e", META, (range, _) => {
      return tools.attribute.enter(range, (after) => {
        this.focusEditableWithin(after);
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

    this.addMenuItemBinding(edit, "Undo", "Z", META, "z", META);
    this.addMenuItemBinding(edit, "Redo", "Y", META, "y", META);

    addMenuRule(edit);

    this.addMenuItemBinding(edit, "Edit", "⏎", "Enter", NONE);
    this.addMenuItemBinding(edit, "New Sibling", "⏎", "Enter", META);
    this.addMenuItemBinding(edit, "New Child", "⏎", "Enter", ALT);

    addMenuRule(edit);

    this.blockItems.add(
      this.addMenuItemBinding(edit, "Move Up", "↑", "ArrowUp", META),
    );
    this.blockItems.add(
      this.addMenuItemBinding(edit, "Move Down", "↓", "ArrowDown", META),
    );
    this.blockItems.add(
      this.addMenuItemBinding(edit, "Move Before", "⇞", "PageUp", META),
    );
    this.blockItems.add(
      this.addMenuItemBinding(edit, "Move After", "⇟", "PageDown", META),
    );

    addMenuRule(edit);

    this.blockItems.add(
      this.addMenuItemBinding(edit, "Delete", "⌫", "Backspace"),
    );

    const go = createMenu(document, "Go");

    this.blockItems.add(
      this.addMenuItemBinding(go, "Previous", "↑", "ArrowUp"),
    );
    this.blockItems.add(
      this.addMenuItemBinding(go, "Next", "↓", "ArrowDown"),
    );
    this.blockItems.add(
      this.addMenuItemBinding(go, "Parent", "←", "ArrowLeft"),
    );
    this.blockItems.add(
      this.addMenuItemBinding(go, "Last Child", "→", "ArrowRight"),
    );

    addMenuRule(go);

    this.blockItems.add(
      this.addMenuItemBinding(go, "First Sibling", "⤒", "Home"),
    );
    this.blockItems.add(
      this.addMenuItemBinding(go, "Previous Sibling", "⇟", "PageUp"),
    );
    this.blockItems.add(
      this.addMenuItemBinding(go, "Next Sibling", "⇞", "PageDown"),
    );
    this.blockItems.add(
      this.addMenuItemBinding(go, "Last Sibling", "⤓", "End"),
    );

    const format = createMenu(document, "Format");

    this.blockItems.add(
      this.addMenuItemBinding(format, "Heading", "1", "¡", META + ALT),
    );
    this.blockItems.add(
      this.addMenuItemBinding(format, "Paragraph", "2", "™", META + ALT),
    );

    addMenuRule(format);

    this.addMenuItemBinding(format, "Collapse", "5", "∞", META + ALT);

    addMenuRule(format);

    this.addMenuItemBinding(format, "Table", "6", "§", META + ALT);
    this.addMenuItemBinding(format, "Numbered List", "7", "¶", META + ALT);
    this.addMenuItemBinding(format, "Bulleted List", "8", "•", META + ALT);
    this.addMenuItemBinding(format, "Flat", "0", "º", META + ALT);

    const text = createMenu(document, "Text");

    this.inlineItems.add(
      this.addMenuItemBinding(text, "Link", "K", "k", META),
    );
    this.inlineItems.add(
      this.addMenuItemBinding(text, "Math", "M", "m", META),
    );

    addMenuRule(text);

    this.inlineItems.add(
      this.addMenuItemBinding(text, "Highlight", "H", "h", META),
    );
    this.inlineItems.add(
      this.addMenuItemBinding(text, "Bold", "B", "b", META),
    );
    this.inlineItems.add(
      this.addMenuItemBinding(text, "Italic", "I", "i", META),
    );
    this.inlineItems.add(
      this.addMenuItemBinding(text, "Underline", "U", "u", META),
    );
    this.inlineItems.add(
      this.addMenuItemBinding(text, "Strikethrough", "-", "-", META),
    );
    this.inlineItems.add(
      this.addMenuItemBinding(text, "Subscript", ",", ",", META),
    );
    this.inlineItems.add(
      this.addMenuItemBinding(text, "Superscript", "'", "'", META),
    );
    this.inlineItems.add(
      this.addMenuItemBinding(text, "Monospace", ".", "`", META),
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

  async handleEvent(event) {
    if (this.verbose && event.type !== "pointermove") {
      console.log("EVENT", event.type, event);
    }
    if (this.tools.search.handlesEvent(event)) {
      await this.tools.search.handleEvent(event);
    } else if (this.tools.attribute.handlesEvent(event)) {
      await this.tools.attribute.handleEvent(event);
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
          await this.keydown(event);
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
        case "selectionchange":
          this.selectionchange(event);
          break;
      }
    }
    if (this.verbose && event.type !== "pointermove") {
      this.logState(event);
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
    this.toInlineMode(event.target);
  }

  focusout(event) {
    event.target.removeAttribute("contenteditable");
    this.toBlockMode(event.target, false);
  }

  // Clipboard events.

  paste(event) {
    event.preventDefault();
    if (this.mode) {
      this.selection.setBlockRange(
        this.editor
          .pasteBlock(this.selection.getBlockRange(), event.clipboardData)
          ?.collapse(),
      );
      this.checkPoint();
    } else {
      this.selection.setInlineRange(
        this.editor
          .paste(this.selection.getInlineRange(), event.clipboardData),
      );
    }
  }

  copy(event) {
    event.preventDefault();
    if (this.mode) {
      this.selection.setBlockRange(
        this.editor
          .copyBlock(this.selection.getBlockRange(), event.clipboardData),
      );
    } else {
      this.selection.setInlineRange(
        this.editor
          .copy(this.selection.getInlineRange(), event.clipboardData),
      );
    }
  }

  cut(event) {
    event.preventDefault();
    if (this.mode) {
      this.selection.setBlockRange(
        this.editor
          .cutBlock(this.selection.getBlockRange(), event.clipboardData),
      );
      this.checkPoint();
    } else {
      this.selection.setInlineRange(
        this.editor
          .cut(this.selection.getInlineRange(), event.clipboardData),
      );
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
      case "insertReplacementText":
      case "insertText": {
        const data = event.data;
        this.selection.setInlinePoint(
          this.editor.insert(this.selection.getInlineRange(), data).to,
        );
        break;
      }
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

  async keydown(event) {
    this.modifiers = //
      (event.altKey ? ALT : 0) +
      (event.metaKey ? META : 0) +
      (event.shiftKey ? SHIFT : 0);

    if (!this.compositionSession) {
      const handled = await this.activateBinding(event.key, this.modifiers);
      if (handled) {
        event.preventDefault();
      }
    }
  }

  mousedown(event) {
    if (
      event.target.classList.contains("menu-title") ||
      event.target.classList.contains("menu-items") ||
      event.target.classList.contains("menu-item")
    ) {
      event.preventDefault();
    }
  }

  click(event) {
    if (this.mode) {
      if (isInMain(event.target)) {
        const editable = event.target.closest(".editable");

        if (event.target.tagName === "A") {
          return;
        } else if (editable) {
          event.preventDefault();
          editable.setAttribute("contenteditable", contenteditable);
          editable.focus();
        } else {
          event.preventDefault();
          this.selection.selectBlock(event.target, event.shiftKey);
        }
      }
    }
  }

  pointerdown(event) {
    if (this.mode) {
      if (!this.pointerId) {
        this.pointerId = event.pointerId;
        this.clientX = event.clientX;
        this.clientY = event.clientY;
      }
      event.preventDefault();
    }
  }

  pointermove(event) {
    if (this.mode) {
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
  }

  pointerup(event) {
    if (this.mode) {
      if (event.pointerId === this.pointerId) {
        if (this.drag) {
          event.preventDefault();

          this.drag.end();
          this.drag = undefined;

          event.target.releasePointerCapture(event.pointerId);
          this.checkPoint();
        }
      }
      this.pointerId = undefined;
    }
  }

  pointercancel(event) {
    if (this.mode) {
      if (event.pointerId === this.pointerId) {
        if (this.drag) {
          this.drag.cancel();
          this.drag = undefined;

          event.target.releasePointerCapture(event.pointerId);
          this.checkPoint();
        }
      }
      this.pointerId = undefined;
    }
  }

  selectionchange(_) {
    const range = this.selection.getInlineRange();
    const element = range?.at.toElement();

    if (element) {
      if (this.mode) {
        if (element.tagName !== "TEXTAREA") {
          this.tools.attribute.hideEditor();
        }
      } else {
        if (element.tagName === "A" || element.tagName === "OUTPUT") {
          this.tools.attribute.showEditor(range);
        } else {
          this.tools.attribute.hideEditor();
        }
      }
    } else {
      this.tools.attribute.hideEditor();
    }
  }

  // A CustomEvent that sets the offsets of the current Selection Range.
  select(event) {
    this.selection.setInlineOffsets(event.detail.start, event.detail.end);
  }

  addMenuItemBinding(menu, text, menuKey, boundKey, modifiers = NONE) {
    return addMenuItem(
      menu,
      text,
      menuKey,
      modifiers,
      this.thunkBinding(boundKey, modifiers),
    );
  }

  thunkBinding(key, modifiers) {
    return () => this.activateBinding(key, modifiers);
  }

  // Look up the binding for `key` and `modifiers` and apply it. Use the current
  // mode to determine which of the two selections to include, and which to set
  // upon return.
  //
  // Undo and Redo have special handling for selection and mode that better
  // align with user expectations. BLOCK mode undo and redo perform INLINE
  // changes without leaving BLOCK mode. Specifically,
  //
  // - If both the command mode and current mode are INLINE, then
  //     - set the INLINE selection and remain in INLINE mode.
  // - If the command mode is BLOCK, then regardless of the current mode,
  //     - set the BLOCK selection and ensure we're in BLOCK mode.
  //
  async activateBinding(key, modifiers) {
    if (modifiers === META && key === "z") {
      const command = this.editor.undo();
      if (command) {
        if (command.getMode()) {
          this.selection.setBlockRange(command.getUndoRange());
          this.mode = true;
        } else {
          this.selection.setInlineRange(command.getUndoRange());
        }
      }
      return true;
    }

    if (modifiers === META && key === "y") {
      const command = this.editor.redo();
      if (command) {
        if (command.getMode()) {
          this.selection.setBlockRange(command.getRedoRange());
          this.mode = true;
        } else {
          this.selection.setInlineRange(command.getRedoRange());
        }
      }
      return true;
    }

    try {
      if (this.mode) {
        const func = this.bindings.getBlock(key, modifiers);
        if (func) {
          const before = this.selection.getBlockRange();
          const after = await func(before, this.mode);
          this.selection.setBlockRange(after);
          return true;
        }
      } else {
        const func = this.bindings.getInline(key, modifiers);
        if (func) {
          const before = this.selection.getInlineRange();
          const after = await func(before, this.mode);
          this.selection.setInlineRange(after);
          return true;
        }
      }
    } catch (e) {
      console.error(e);
    }

    return false;
  }

  checkPoint() {
    this.checkPointPromise = this.checkPointPromise
      .then(async () => {
        this.calculator.update();
        await this.data.store();
      })
      .catch((e) => {
        console.error(e);
      });
  }

  logState(event) {
    const iatr = this.selection.getInlineRange()?.at.reference;
    const iatc = this.selection.getInlineRange()?.at.container;

    const batc = this.selection.getBlockRange()?.at.container;
    const batr = this.selection.getBlockRange()?.at.reference;

    const itor = this.selection.getInlineRange()?.to.reference;
    const itoc = this.selection.getInlineRange()?.to.container;

    const btor = this.selection.getBlockRange()?.to.reference;
    const btoc = this.selection.getBlockRange()?.to.container;

    const iok = typeof iatr === "number" || iatr?.isConnected;
    const bok = typeof batr === "number" || batr?.isConnected;

    const err = "margin-left: 1em; color: red";
    const aok = "margin-left: 1em; color: green";

    console.group(
      "STATE",
      event.type,
      "mode:",
      this.mode ? "BLOCK" : "INLINE",
      "activeElement:",
      this.document.activeElement,
    );

    console.log("%cINLINE at:", iok ? aok : err, iatr, iatc);
    console.log("%cINLINE to:", iok ? aok : err, itor, itoc);
    console.log("%cBLOCK at:", bok ? aok : err, batr, batc);
    console.log("%cBLOCK to:", bok ? aok : err, btor, btoc);

    console.groupEnd();
  }
}
