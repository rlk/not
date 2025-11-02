import { nodeToString } from "./modules/document.js";
import { Editor } from "./modules/editor.js";
import { Point } from "./modules/point.js";
import { Range } from "./modules/range.js";

function currentRange() {
  const range = document.getSelection().getRangeAt(0);
  console.log(`start: ${document.getSelection().getRangeAt(0).startOffset}`);
  console.log(`end: ${document.getSelection().getRangeAt(0).endOffset}`);
  return Range.from(
    Point.fromContainerOffset(range.startContainer, range.startOffset),
    Point.fromContainerOffset(range.endContainer, range.endOffset),
  );
}

const editor = new Editor(document);

document.addEventListener("beforeinput", (event) => {
  console.log("beforeinput: ", event);
  console.log("range: ", currentRange());
  switch (event.inputType) {
    case "insertText":
    case "insertFromPaste":
    case "insertCompositionText":
    case "insertReplacementText":
      editor.insert(currentRange(), event.data);
      document.getSelection().removeAllRanges();
      document.getSelection().setPosition(event.target);
      break;
    case "deleteWordBackward":
    case "deleteWordForward":
    case "deleteSoftLineBackward":
    case "deleteSoftLineForward":
    case "deleteByCut":
    case "deleteContentBackward":
    case "deleteContentForward":
      editor.delete(currentRange());
      break;
  }
  event.preventDefault();
});

document.addEventListener("keydown", (event) => {
  console.log("keydown: ", event);
  if (event.metaKey) {
    if (event.key === "b") {
      editor.strong(currentRange());
      event.preventDefault();
    }
    if (event.key === "i") {
      editor.em(currentRange());
      event.preventDefault();
    }

    if (event.key === "z") {
      if (event.shiftKey) {
        editor.redo();
      } else {
        editor.undo();
      }
      event.preventDefault();
    }
  }
});
