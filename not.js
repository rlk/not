import { Editor } from "./modules/editor.js";
import { Point } from "./modules/point.js";
import { Range } from "./modules/range.js";

function currentRange() {
  const range = document.getSelection().getRangeAt(0);
  return Range.from(
    Point.fromContainerOffset(range.startContainer, range.startOffset),
    Point.fromContainerOffset(range.endContainer, range.endOffset),
  );
}

const editor = new Editor(document);
const editable = document.querySelector("#editable");

editable.addEventListener("keydown", event => {
  if (event.metaKey) {
    if (event.key == "b") {
      editor.strong(currentRange());
    }
    if (event.key == "i") {
      editor.em(currentRange());
    }
    if (event.key == "z") {
      if (event.shiftKey) {
        editor.redo();
      } else {
        editor.undo();
      }
    }
  }
});
