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

const parser = new DOMParser();

expect.extend({
  toEqualRange,
  toEqualPoint,
});

const editorTestCases = [
  {
    desc: "insert at the start of a text node",
    assumeHTML: "<p>FEB MAR</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (editor, range) => editor.insert(range, "JAN "),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 0, 0),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 0, 4),
      ),
  },
  {
    desc: "insert in the middle of a text node",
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
    desc: "insert at the end of a text node",
    assumeHTML: "<p>JAN FEB</p>",
    expectHTML: "<p>JAN FEB MAR</p>",
    edit: (editor, range) => editor.insert(range, " MAR"),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 7),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 7),
        Point.fromQueryIndexOffset(document, "p", 0, 11),
      ),
  },
  {
    desc: "delete from the start of a text node",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>FEB MAR</p>",
    edit: (editor, range) => editor.delete(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 0, 4),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 0),
        Point.fromQueryIndexOffset(document, "p", 0, 0),
      ),
  },
  {
    desc: "delete from the middle of a text node",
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
    desc: "delete from the end of a text node",
    assumeHTML: "<p>JAN FEB MAR</p>",
    expectHTML: "<p>JAN FEB</p>",
    edit: (editor, range) => editor.delete(range),
    preRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 7),
        Point.fromQueryIndexOffset(document, "p", 0, 11),
      ),
    postRange: (document) =>
      Range.from(
        Point.fromQueryIndexOffset(document, "p", 0, 7),
        Point.fromQueryIndexOffset(document, "p", 0, 7),
      ),
  },
  {
    desc: "make heading at point",
    assumeHTML: "<ul><li><p>JAN</p></li><li><p>FEB</p></li></ul>",
    expectHTML: "<ul><li><h2>JAN</h2></li><li><p>FEB</p></li></ul>",
    edit: (editor, range) => editor.heading(range),
    preRange: (document) => Range.from(
      Point.fromQueryIndex(document, "ul", 0),
      Point.fromQueryIndex(document, "ul", 0),
    ),
    postRange: (document) => Range.from(
      Point.fromQueryIndex(document, "ul", 0),
      Point.fromQueryIndex(document, "ul", 0),
    ),
  },
  {
    desc: "make heading in selection",
    assumeHTML: "<ul><li><p>JAN</p></li><li><p>FEB</p></li></ul>",
    expectHTML: "<ul><li><h2>JAN</h2></li><li><h2>FEB</h2></li></ul>",
    edit: (editor, range) => editor.heading(range),
    preRange: (document) => Range.from(
      Point.fromQueryIndex(document, "ul", 0),
      Point.fromQueryIndex(document, "ul", 2),
    ),
    postRange: (document) => Range.from(
      Point.fromQueryIndex(document, "ul", 0),
      Point.fromQueryIndex(document, "ul", 2),
    ),
  },
  {
    desc: "make paragraph at point",
    assumeHTML: "<ul><li><h2>JAN</h2></li><li><h2>FEB</h2></li></ul>",
    expectHTML: "<ul><li><p>JAN</p></li><li><h2>FEB</h2></li></ul>",
    edit: (editor, range) => editor.paragraph(range),
    preRange: (document) => Range.from(
      Point.fromQueryIndex(document, "ul", 0),
      Point.fromQueryIndex(document, "ul", 0),
    ),
    postRange: (document) => Range.from(
      Point.fromQueryIndex(document, "ul", 0),
      Point.fromQueryIndex(document, "ul", 0),
    ),
  },
  {
    desc: "make paragraph in selection",
    assumeHTML: "<ul><li><h2>JAN</h2></li><li><h2>FEB</h2></li></ul>",
    expectHTML: "<ul><li><p>JAN</p></li><li><p>FEB</p></li></ul>",
    edit: (editor, range) => editor.paragraph(range),
    preRange: (document) => Range.from(
      Point.fromQueryIndex(document, "ul", 0),
      Point.fromQueryIndex(document, "ul", 2),
    ),
    postRange: (document) => Range.from(
      Point.fromQueryIndex(document, "ul", 0),
      Point.fromQueryIndex(document, "ul", 2),
    ),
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
    ({ desc, assumeHTML, expectHTML, edit, preRange, postRange }) => {
      describe(desc, () => {
        let document;
        let editor;

        beforeAll(() => {
          document = parser.parseFromString(assumeHTML, "text/html");
          editor = new Editor(document);
        });

        it(`performs ${desc}`, () => {
          const got = edit(editor, preRange(document));
          expect(document.body.innerHTML).toEqual(expectHTML);
          expect(got).toEqualRange(postRange(document));
        });

        it(`reverts ${desc}`, () => {
          const got = editor.undo();
          expect(document.body.innerHTML).toEqual(assumeHTML);
          expect(got.getPreRange()).toEqualRange(preRange(document));
        });

        it(`repeats ${desc}`, () => {
          const got = editor.redo();
          expect(document.body.innerHTML).toEqual(expectHTML);
          expect(got.getPostRange()).toEqualRange(postRange(document));
        });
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
