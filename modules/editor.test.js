// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { assertSpyCalls, spy } from "@std/testing/mock";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { Editor } from "./editor.js";
import { expect } from "@std/expect";
import { Point, toEqualPoint } from "./point.js";
import { Range, toEqualRange } from "./range.js";
import { toEqualDocument } from "./document.js";

const parser = new DOMParser();

expect.extend({
  toEqualDocument,
  toEqualRange,
  toEqualPoint,
});

const editorTestCases = [
  {
    desc: "insert",
    assumeHTML: "<p>JAN MAR</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (editor, range) => editor.insert(range, "FEB "),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 4),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 8),
      ),
  },
  {
    desc: "delete",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN MAR</p>",
    edit: (editor, range) => editor.delete(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 8),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 4),
      ),
  },
  {
    desc: "create child with no children",
    assumeHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p>JAN</p>
          <ul>
            <li><p contenteditable="plaintext-only"></p></li>
          </ul>
        </li>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range) => editor.createChild(range),
    preRange: (document) =>
      Range.at(
        document.querySelector("ul > li"),
      ),
    postRange: (document) =>
      Range.over(
        document.querySelector("ul > li > ul > li"),
      ),
  },
  {
    desc: "create child with children",
    assumeHTML: `
      <ul>
        <li><p>JAN</p>
          <ul>
            <li><p>1</p></li>
            <li><p>2</p></li>
          </ul>
        </li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p>JAN</p>
          <ul>
            <li><p contenteditable="plaintext-only"></p></li>
            <li><p>1</p></li>
            <li><p>2</p></li>
          </ul>
        </li>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range) => editor.createChild(range),
    preRange: (document) =>
      Range.at(
        document.querySelector("ul > li"),
      ),
    postRange: (document) =>
      Range.over(
        document.querySelector("ul > li > ul > li"),
      ),
  },
  {
    desc: "create sibling at point",
    assumeHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p contenteditable="plaintext-only"></p></li>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range) => editor.createSibling(range),
    preRange: (document) =>
      Range.at(
        document.querySelector("ul > li"),
      ),
    postRange: (document) =>
      Range.over(
        document.querySelector("ul > li:nth-child(2)"),
      ),
  },
  {
    desc: "create sibling of selection",
    assumeHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p contenteditable="plaintext-only"></p></li>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range) => editor.createSibling(range),
    preRange: (document) =>
      Range.over(
        document.querySelector("ul > li"),
      ),
    postRange: (document) =>
      Range.over(
        document.querySelector("ul > li"),
      ),
  },
  {
    desc: "deleteBlock at point",
    assumeHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range) => editor.deleteBlock(range),
    preRange: (document) =>
      Range.at(
        document.querySelector("ul > li"),
      ),
    postRange: (document) =>
      Range.at(
        document.querySelector("body"),
      ),
  },
  {
    desc: "deleteBlock selection",
    assumeHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range) => editor.deleteBlock(range),
    preRange: (document) =>
      Range.over(
        document.querySelector("ul > li"),
      ),
    postRange: (document) =>
      Range.at(
        document.querySelector("body"),
      ),
  },
  {
    desc: "deleteBlock selection of all siblings",
    assumeHTML: `
      <ul>
        <li>
          <p>ABC</p>
          <ul>
            <li><p>JAN</p></li>
            <li><p>FEB</p></li>
            <li><p>MAR</p></li>
          </ul>
        </li>
      </ul>`,
    expectHTML: `
      <ul>
        <li>
          <p>ABC</p>
        </li>
      </ul>`,
    edit: (editor, range) => editor.deleteBlock(range),
    preRange: (document) =>
      Range.toLast(
        document.querySelector("ul > li > ul > li"),
      ),
    postRange: (document) =>
      Range.builder("ul > li").build(document);
      // Range.at(
      //   document.querySelector("ul > li"),
      // ),
  },
  {
    desc: "pasteBlock at point",
    assumeHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p contenteditable="plaintext-only">!!!</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range, data) => editor.pasteBlock(range, data),
    preRange: (document) =>
      Range.at(
        document.querySelector("ul > li"),
      ),
    postRange: (document) =>
      Range.over(
        document.querySelector("ul > li:nth-child(2)"),
      ),
    clipboard: `<li><p>!!!</p></li>`,
  },
  {
    desc: "pasteBlock at selection",
    assumeHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p contenteditable="plaintext-only">!!!</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range, data) => editor.pasteBlock(range, data),
    preRange: (document) => Range.over(document.querySelector("ul > li")),
    postRange: (document) => Range.over(document.querySelector("ul > li")),
    clipboard: `<li><p>!!!</p></li>`,
  },
  {
    desc: "cutBlock",
    assumeHTML: `
      <ul>
        <li><p>JAN</p></li>
        <li><p>FEB</p></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p>FEB</p></li>
      </ul>`,
    edit: (editor, range, data) => editor.cutBlock(range, data),
    preRange: (document) => Range.over(document.querySelector("ul > li")),
    postRange: (document) => Range.at(document.querySelector("body")),
    test: (data) =>
      data.getData("text/html") ===
        '<li><p contenteditable="plaintext-only">JAN</p></li>',
  },
  {
    desc: "make heading at point",
    assumeHTML: "<ul><li><p>JAN</p></li><li><p>FEB</p></li></ul>",
    expectHTML: "<ul><li><h2>JAN</h2></li><li><p>FEB</p></li></ul>",
    edit: (editor, range) => editor.heading(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "ul", 0),
        Point.fromQueryIndex(document, "ul", 0),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "ul", 0),
        Point.fromQueryIndex(document, "ul", 0),
      ),
  },
  {
    desc: "make heading of selection",
    assumeHTML: "<ul><li><p>JAN</p></li><li><p>FEB</p></li></ul>",
    expectHTML: "<ul><li><h2>JAN</h2></li><li><h2>FEB</h2></li></ul>",
    edit: (editor, range) => editor.heading(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "ul", 0),
        Point.fromQueryIndex(document, "ul", 2),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndex(document, "ul", 0),
        Point.fromQueryIndex(document, "ul", 2),
      ),
  },
  {
    desc: "make paragraph at point",
    assumeHTML: `
      <ul>
        <li><h2 contenteditable="plaintext-only">JAN</h2></li>
        <li><h2 contenteditable="plaintext-only">FEB</h2></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p contenteditable="plaintext-only">JAN</p></li>
        <li><h2 contenteditable="plaintext-only">FEB</h2></li>
      </ul>`,
    edit: (editor, range) => editor.paragraph(range),
    preRange: (document) =>
      Range.at(
        document.querySelector("ul > li"),
      ),
    postRange: (document) =>
      Range.at(
        document.querySelector("ul > li"),
      ),
  },
  {
    desc: "make paragraph of selection",
    assumeHTML: `
      <ul>
        <li><h2 contenteditable="plaintext-only">JAN</h2></li>
        <li><h2 contenteditable="plaintext-only">FEB</h2></li>
      </ul>`,
    expectHTML: `
      <ul>
        <li><p contenteditable="plaintext-only">JAN</p></li>
        <li><p contenteditable="plaintext-only">FEB</p></li>
      </ul>`,
    edit: (editor, range) => editor.paragraph(range),
    preRange: (document) => Range.toLast(document.querySelector("ul > li")),
    postRange: (document) => Range.toLast(document.querySelector("ul > li")),
  },
  {
    desc: "make ordered",
    assumeHTML: "<ul><li><p>JAN</p></li><li><p>FEB</p></li></ul>",
    expectHTML: "<ol><li><p>JAN</p></li><li><p>FEB</p></li></ol>",
    edit: (editor, range) => editor.ordered(range),
    preRange: (document) => Range.of(Point.fromQueryIndex(document, "ul", 0)),
    postRange: (document) => Range.of(Point.fromQueryIndex(document, "ol", 0)),
  },
  {
    desc: "make unordered",
    assumeHTML: "<ol><li><p>JAN</p></li><li><p>FEB</p></li></ol>",
    expectHTML: "<ul><li><p>JAN</p></li><li><p>FEB</p></li></ul>",
    edit: (editor, range) => editor.unordered(range),
    preRange: (document) => Range.of(Point.fromQueryIndex(document, "ol", 0)),
    postRange: (document) => Range.of(Point.fromQueryIndex(document, "ul", 0)),
  },
  {
    desc: "make code",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN <code>FEB</code> MAR</p>",
    edit: (editor, range) => editor.code(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "code", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 2, 0),
      ),
  },
  {
    desc: "make em",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN <em>FEB</em> MAR</p>",
    edit: (editor, range) => editor.em(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "em", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 2, 0),
      ),
  },
  {
    desc: "make strong",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN <strong>FEB</strong> MAR</p>",
    edit: (editor, range) => editor.strong(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 4),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "strong", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 2, 0),
      ),
  },
  {
    desc: "unmake strong",
    assumeHTML: "<p><strong>JAN FEB MAR</strong></p>",
    expectHTML: "<p><strong>JAN</strong> FEB <strong>MAR</strong></p>",
    edit: (editor, range) => editor.strong(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "strong", 0, 3),
        Point.fromQueryIndexOffset(document, "strong", 0, 8),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 1, 0),
        Point.fromQueryIndexOffset(document, "strong:nth-child(2)", 0, 0),
      ),
  },
];

describe("editor", () => {
  editorTestCases.forEach(
    (
      {
        desc,
        assumeHTML,
        expectHTML,
        edit,
        preRange,
        postRange,
        clipboard,
        test,
      },
    ) => {
      describe(desc, () => {
        let assumeDocument;
        let expectDocument;
        let document;
        let editor;
        let data;

        beforeAll(() => {
          assumeDocument = parser.parseFromString(assumeHTML, "text/html");
          expectDocument = parser.parseFromString(expectHTML, "text/html");
          document = parser.parseFromString(assumeHTML, "text/html");
          document.createRange = createRangeWithFragment(document);
          editor = new Editor(document);
          data = new MockData(clipboard);
        });

        it(`performs ${desc}`, () => {
          const got = edit(editor, preRange(document), data);
          expect(document).toEqualDocument(expectDocument);
          expect(got).toEqualRange(postRange(expectDocument));
        });

        it(`reverts ${desc}`, () => {
          const got = editor.undo();
          expect(document).toEqualDocument(assumeDocument);
          expect(got.getPreRange()).toEqualRange(preRange(assumeDocument));
        });

        it(`repeats ${desc}`, () => {
          const got = editor.redo();
          expect(document).toEqualDocument(expectDocument);
          expect(got.getPostRange()).toEqualRange(postRange(expectDocument));
        });

        if (test) {
          it(`checks ${desc}`, () => {
            expect(test(data)).toBeTruthy();
          });
        }
      });
    },
  );
});

describe("editor merges commands", () => {
  const html = "<p>JAN FEB</p>";
  let document;
  let editor;
  let text;

  beforeAll(() => {
    document = parser.parseFromString(html, "text/html");
    editor = new Editor(document);
    text = document.body.firstChild.firstChild;
  });

  it("takes a first insert", () => {
    editor.insert(Range.of(Point.of(text, 7)), " MAR");
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR</p>");
  });

  it("takes a second insert", () => {
    editor.insert(Range.of(Point.of(text, 11)), " APR");
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR APR</p>");
  });

  it("undoes both at once", () => {
    const command = editor.undo();
    expect(document.body.innerHTML).toEqual("<p>JAN FEB</p>");
    expect(command.getPreRange()).toEqualRange(
      Range.of(Point.of(text, 7)),
    );
  });

  it("redoes both at once", () => {
    const command = editor.redo();
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR APR</p>");
    expect(command.getPostRange()).toEqualRange(
      Range.from(Point.of(text, 7), Point.of(text, 15)),
    );
  });
});

describe("editor doesn't merge commands", () => {
  const html = "<p>JAN FEB</p>";
  let document;
  let editor;
  let text;

  beforeAll(() => {
    document = parser.parseFromString(html, "text/html");
    editor = new Editor(document);
    text = document.body.firstChild.firstChild;
  });

  it("takes a first insert", () => {
    editor.insert(Range.of(Point.of(text, 7)), " MAR");
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR</p>");
  });

  it("takes a second insert", () => {
    editor.insert(Range.of(Point.of(text, 7)), " !!!");
    expect(document.body.innerHTML).toEqual("<p>JAN FEB !!! MAR</p>");
  });

  it("undoes only one", () => {
    const command = editor.undo();
    expect(document.body.innerHTML).toEqual("<p>JAN FEB MAR</p>");
    expect(command.getPreRange()).toEqualRange(
      Range.of(Point.of(text, 7)),
    );
  });

  it("redoes both at once", () => {
    const command = editor.redo();
    expect(document.body.innerHTML).toEqual("<p>JAN FEB !!! MAR</p>");
    expect(command.getPostRange()).toEqualRange(
      Range.from(Point.of(text, 7), Point.of(text, 11)),
    );
  });
});

describe("editor alert", () => {
  const html = "<p></p>";
  let document;
  let editor;
  let bellSpy;

  beforeAll(() => {
    document = parser.parseFromString(html, "text/html");
    editor = new Editor(document);
    bellSpy = spy(editor, "bell");
  });

  it("beeps on empty undo stack", () => {
    editor.undo();
    assertSpyCalls(bellSpy, 1);
  });

  it("beeps on empty redo stack", () => {
    editor.redo();
    assertSpyCalls(bellSpy, 2);
  });
});

function createRangeWithFragment(document) {
  return function (_) {
    return {
      selectNode: function (_) {},
      createContextualFragment: function (html) {
        const fragment = document.createDocumentFragment();
        const pastable = parser.parseFromString(html, "text/html");

        Array.from(pastable.body.childNodes).forEach((node) => {
          fragment.appendChild(node);
        });
        return fragment;
      },
    };
  };
}

// https://developer.mozilla.org/en-US/docs/Web/API/DataTransfer
class MockData {
  constructor(html) {
    this.data = new Map();
    this.data.set("text/html", html);
  }
  getData(type) {
    return this.data.get(type);
  }
  setData(type, data) {
    this.data.set(type, data);
  }
  clearData() {
    this.data.clear();
  }
}
