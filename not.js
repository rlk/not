import { Editor } from "./modules/editor.js";

const editor = new Editor();
const editable = document.querySelector("#editable");

editable.addEventListener("keydown", event => {
  if (event.metaKey) {
    if (event.key == "b") {
      editor.strong();
    }
  }
});

// document.querySelector('#editable').addEventListener('input', event => {
// });
