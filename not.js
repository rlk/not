import { Editor } from "./modules/editor.js";
import { getRange } from "./modules/document.js";

const editor = new Editor(document);
const editable = document.querySelector("#editable");

editable.addEventListener("keydown", event => {
  if (event.metaKey) {
    if (event.key == "b") {
      editor.strong(getRange(document));
    }
    if (event.key == "i") {
      editor.em(getRange(document));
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
