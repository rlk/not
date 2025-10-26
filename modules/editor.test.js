import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Editor } from "./editor.js";

const parser = new DOMParser();

const editorTestCases = [
  // {
  //   desc: "make strong",
  //   html: "<p>JAN FEB MAR</p>",
  //   want: "<p>JAN <strong>FEB</strong> MAR</p>",
  //   action: (document, editor) =>
  //     editor.strong([
  //       { node: document.querySelector("p").firstChild, index: 4 },
  //       { node: document.querySelector("p").firstChild, index: 7 },
  //     ]),
  // },
  // {
  //   desc: "add strong to the left",
  //   html: "<p>JAN <strong>FEB</strong> MAR</p>",
  //   want: "<p><strong>JAN FEB</strong> MAR</p>",
  //   action: (document, editor) =>
  //     editor.strong([
  //       { node: document.querySelector("p").firstChild, index: 0 },
  //       { node: document.querySelector("strong").firstChild, index: 2 },
  //     ]),
  // },
  // {
  //   desc: "add strong to the right",
  //   html: "<p>JAN <strong>FEB</strong> MAR</p>",
  //   want: "<p>JAN <strong>FEB MAR</strong></p>",
  //   action: (document, editor) =>
  //     editor.strong([
  //       { node: document.querySelector("strong").firstChild, index: 2 },
  //       { node: document.querySelector("p"), index: 3 },
  //       // { node: document.querySelector("p").childNodes[2].firstChild, index: 3 },
  //     ]),
  // },
];

describe("editor", () => {
  editorTestCases.forEach(({ desc, html, want, action }) => {
    describe(desc, () => {
      let document;
      let editor;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        editor = new Editor(document);
      });

      it(`works ${desc}`, () => {
        action(document, editor);
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        editor.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        editor.redo();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});
