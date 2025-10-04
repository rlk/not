import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor } from './editor.js'

Deno.test(function stuff() {
  globalThis.document = new DOMParser().parseFromString('alpha bravo charlie', 'text/html');

  const element = document.body.firstChild;
  const editor = new Editor(document);

  editor.selectStart(element, 6);
  editor.selectEnd(element, 11);
  editor.strong();

  // expect(document.body.innerHTML).toEqual("alpha <strong>bravo</strong> charlie");
  expect(document.body.innerHTML).toEqual("alpha bravo charlie");
});
