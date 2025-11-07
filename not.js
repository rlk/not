import { Editor } from "./modules/editor.js";
import { Point } from "./modules/point.js";
import { Range } from "./modules/range.js";

function getRangeFromRange({ start, end }) {
  const range = document.createRange();
  range.setStart(start.toContainer(), start.toOffset());
  range.setEnd(end.toContainer(), end.toOffset());
  return range;
}

function getRangeFromPoint({ _, end }) {
  const range = document.createRange();
  range.setStart(end.toContainer(), end.toOffset());
  range.setEnd(end.toContainer(), end.toOffset());
  return range;
}

function setCurrentRange(range) {
  if (range) {
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(getRangeFromRange(range));
  }
}

function setCurrentPoint(range) {
  if (range) {
    document.getSelection().removeAllRanges();
    document.getSelection().addRange(getRangeFromPoint(range));
  }
}

function getCurrentRange() {
  const range = document.getSelection().getRangeAt(0);
  return Range.from(
    Point.fromContainerOffset(range.startContainer, range.startOffset),
    Point.fromContainerOffset(range.endContainer, range.endOffset),
  );
}

const editor = new Editor(document);

document.addEventListener("compositionstart", (event) => {
  console.log("compositionstart: ", event);
});

document.addEventListener("compositionupdate", (event) => {
  console.log("compositionupdate: ", event);
});

document.addEventListener("compositionend", (event) => {
  console.log("compositionend: ", event);
});

document.addEventListener("beforeinput", (event) => {
  console.log("beforeinput: ", event);
  switch (event.inputType) {
    case "insertCompositionText":
      setCurrentPoint(editor.insert(getCurrentRange(), event.data));
      return;
    case "insertFromDrop":
    case "insertFromPaste":
    case "insertReplacementText":
    case "insertText":
      setCurrentPoint(editor.insert(getCurrentRange(), event.data));
      break;
    case "deleteByCut":
    case "deleteByDrag":
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    case "deleteContentBackward":
      document.getSelection().modify("extend", "backward", "character");
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    case "deleteContentForward":
      document.getSelection().modify("extend", "forward", "character");
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    case "deleteWordBackward":
      document.getSelection().modify("extend", "backward", "word");
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
    case "deleteWordForward":
      document.getSelection().modify("extend", "forward", "word");
      setCurrentRange(editor.delete(getCurrentRange()));
      break;
  }
  event.preventDefault();
});

document.addEventListener("keydown", (event) => {
  console.log("keydown: ", event);
  if (event.metaKey) {
    if (event.key === "b") {
      setCurrentRange(editor.strong(getCurrentRange()));
      event.preventDefault();
    }
    if (event.key === "i") {
      setCurrentRange(editor.em(getCurrentRange()));
      event.preventDefault();
    }

    if (event.key === "z") {
      if (event.shiftKey) {
        setCurrentRange(editor.redo());
      } else {
        setCurrentRange(editor.undo());
      }
      event.preventDefault();
    }
  }
});
