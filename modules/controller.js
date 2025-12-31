// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { rootTag } from "./document.js";
import { ALT, META, NONE, SHIFT } from "./bindings.js";

export class Controller {
  constructor(document, bindings, selection, editor, data) {
    this.blockMode = true;
    this.modifiers = 0;

    bindings.setBlock("Enter", ALT, (range) => {
      return selection.enter(editor.createChild(range));
    });
    bindings.setBlock("Enter", META, (range) => {
      return selection.enter(editor.createSibling(range));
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
    bindings.setBlock("7", META + SHIFT, (range) => {
      return editor.ordered(range);
    });
    bindings.setBlock("8", META + SHIFT, (range) => {
      return editor.unordered(range);
    });

    bindings.setInline("b", META, (range) => {
      return editor.strong(range);
    });
    bindings.setInline("i", META, (range) => {
      return editor.em(range);
    });

    bindings.setBlock("Enter", NONE, (range) => {
      return selection.enter(range);
    });
    bindings.setInline("Enter", NONE, (range) => {
      return selection.leave(range);
    });
    bindings.setInline("Enter", SHIFT, (range) => {
      return selection.leave(range);
    });
    bindings.setInline("Escape", NONE, (range) => {
      return selection.leave(range);
    });

    bindings.setBlock(" ", NONE, (range) => {
      return selection.center(range);
    });

    bindings.setBlock("ArrowDown", NONE, (range) => {
      return selection.moveNext(range);
    });
    bindings.setBlock("ArrowDown", ALT, (range) => {
      return selection.jumpNext(range);
    });
    bindings.setBlock("ArrowDown", SHIFT, (range) => {
      return selection.selectNext(range);
    });
    bindings.setBlock("ArrowUp", NONE, (range) => {
      return selection.movePrevious(range);
    });
    bindings.setBlock("ArrowUp", ALT, (range) => {
      return selection.jumpPrevious(range);
    });
    bindings.setBlock("ArrowUp", SHIFT, (range) => {
      return selection.selectPrevious(range);
    });
    bindings.setBlock("ArrowLeft", NONE, (range) => {
      return selection.moveOut(range);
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

    // insertCompositionText is not cancelable, so we can't intercept it and
    // add it to the undo stack. It's going to hit the DOM, so just let it.
    // When it starts, grab the text node contents. When it ends, put it back.
    // Then do the insert.

    document.addEventListener("compositionstart", (event) => {
      this.compositionStartValue = event.target.firstChild.nodeValue;
      this.compositionStartRange = selection.getInlineRange();
    });

    document.addEventListener("compositionend", (event) => {
      if (this.compositionStartValue) {
        event.target.firstChild.nodeValue = this.compositionStartValue;
        selection.setInlinePoint(
          editor.insert(this.compositionStartRange, event.data).to,
        );
      }
      this.compositionStartValue = undefined;
    });

    // Drag-and-drop is entirely omitted, as the position of the drop target
    // can't be reliably inferred cross-browser.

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

    // Focus handling.

    document.addEventListener("focusout", (event) => {
      selection.focusOut(event.target, this.modifiers === SHIFT);
      this.blockMode = true;
      data.storeAsync();
    });

    document.addEventListener("focusin", (event) => {
      selection.focusIn(event.target);
      this.blockMode = false;
    });

    // Clipboard handling

    document.addEventListener("cut", (event) => {
      if (this.blockMode) {
        selection.setBlockRange(
          editor.cutBlock(
            selection.getBlockRange(),
            event.clipboardData,
          ),
        );
        data.storeAsync();
        event.preventDefault();
      }
    });

    document.addEventListener("copy", (event) => {
      if (this.blockMode) {
        selection.setBlockRange(
          editor.copyBlock(
            selection.getBlockRange(),
            event.clipboardData,
          ),
        );
        event.preventDefault();
      }
    });

    document.addEventListener("paste", (event) => {
      if (this.blockMode) {
        selection.setBlockRange(
          editor.pasteBlock(
            selection.getBlockRange(),
            event.clipboardData,
          )
            .collapse(),
        );
        data.storeAsync();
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
          selection.setInlineRange(
            editor.delete(selection.getInlineRange()),
          );
          break;
        }
        case "deleteContentBackward": {
          if (document.getSelection().isCollapsed) {
            document.getSelection().modify(
              "extend",
              "backward",
              "character",
            );
          }
          selection.setInlineRange(
            editor.delete(selection.getInlineRange()),
          );
          break;
        }
        case "deleteContentForward": {
          if (document.getSelection().isCollapsed) {
            document.getSelection().modify(
              "extend",
              "forward",
              "character",
            );
          }
          selection.setInlineRange(
            editor.delete(selection.getInlineRange()),
          );
          break;
        }
        case "deleteWordBackward": {
          document.getSelection().modify("extend", "backward", "word");
          selection.setInlineRange(
            editor.delete(selection.getInlineRange()),
          );
          break;
        }
        case "deleteWordForward": {
          document.getSelection().modify("extend", "forward", "word");
          selection.setInlineRange(
            editor.delete(selection.getInlineRange()),
          );
          break;
        }
        case "deleteHardLineBackward":
        case "deleteSoftLineBackward": {
          document.getSelection().modify(
            "extend",
            "backward",
            "lineboundary",
          );
          selection.setInlineRange(
            editor.delete(selection.getInlineRange()),
          );
          break;
        }
        case "deleteHardLineForward":
        case "deleteSoftLineForward": {
          document.getSelection().modify(
            "extend",
            "forward",
            "lineboundary",
          );
          selection.setInlineRange(
            editor.delete(selection.getInlineRange()),
          );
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
          this.modifiers = //
            (event.altKey ? ALT : 0) +
            (event.metaKey ? META : 0) +
            (event.shiftKey ? SHIFT : 0);

          if (this.blockMode) {
            const func = bindings.getBlock(event.key, this.modifiers);
            if (func) {
              selection.setBlockRange(
                func(selection.getBlockRange()),
              );
              event.preventDefault();
              data.storeAsync();
            }
          } else {
            const func = bindings.getInline(event.key, this.modifiers);
            if (func) {
              selection.setInlineRange(
                func(selection.getInlineRange()),
              );
              event.preventDefault();
            }
          }
        }
      }
    });
  }
}
