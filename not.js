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

let beforeInputValue;

document.addEventListener("beforeinput", (event) => {
  console.log("beforeinput: ", event.srcElement.firstChild.nodeValue);
  beforeInputValue = event.srcElement.firstChild.nodeValue;
});

document.addEventListener("input", (event) => {
  console.log("input: ", event.srcElement.firstChild.nodeValue);
  editor.input(
    event.srcElement.firstChild,
    event.srcElement.firstChild.nodeValue,
    beforeInputValue,
  );
});

document.addEventListener("keydown", (event) => {
  console.log(event);
  if (event.metaKey) {
    if (event.key == "b") {
      editor.strong(currentRange());
      event.preventDefault();
    }
    if (event.key == "i") {
      editor.em(currentRange());
      event.preventDefault();
    }

    if (event.key == "z") {
      if (event.shiftKey) {
        editor.redo();
      } else {
        editor.undo();
      }
      event.preventDefault();
    }
  }
});
