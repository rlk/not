// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { capture } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range } from "./range.js";

setParser(new MockDOMParser());

const captureTestCases = [
  {
    desc: "with an empty range",
    html: "JAN FEB MAR",
    want: "JAN FEB MAR",
    name: "U",
    selection: Range.at("body").atText(3),
  },
  {
    desc: "within 1 text node at start",
    html: "JAN FEB MAR",
    want: "<u>JAN</u> FEB MAR",
    name: "U",
    selection: Range.at("body").atText(0).toText(3),
  },
  {
    desc: "within 1 text node in middle",
    html: "JAN FEB MAR",
    want: "JAN <u>FEB</u> MAR",
    name: "U",
    selection: Range.at("body").atText(4).toText(7),
  },
  {
    desc: "within 1 text node at end",
    html: "JAN FEB MAR",
    want: "JAN FEB <u>MAR</u>",
    name: "U",
    selection: Range.at("body").atText(8).toText(11),
  },
  {
    desc: "within 1 element node at start",
    html: "<br><br><img><img><hr><hr>",
    want: "<u><br><br></u><img><img><hr><hr>",
    name: "U",
    selection: Range.at("br").to("img"),
  },
  {
    desc: "within 1 element node in middle",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><u><img><img></u><hr><hr>",
    name: "U",
    selection: Range.at("img").to("hr"),
  },
  {
    desc: "within 1 element node at end",
    html: "<br><br><img><img><hr><hr>",
    want: "<br><br><img><img><u><hr><hr></u>",
    name: "U",
    selection: Range.at("hr").toEnd(),
  },
  {
    desc: "across 2 text nodes",
    html: "JAN <b>FEB</b><i>MAR</i> APR",
    want: "JAN <b>F</b><u><b>EB</b><i>MA</i></u><i>R</i> APR",
    name: "U",
    selection: Range.at("b").atText(1).to("i").toText(2),
  },
  {
    desc: "expand to the left",
    html: "<p>JAN <b>FEB</b> MAR</p>",
    want: "<p><b>JAN FEB</b> MAR</p>",
    name: "B",
    selection: Range.at("p").atText(0).to("b").toText(2),
  },
  {
    desc: "expand to the right",
    html: "<p>JAN <b>FEB</b> MAR</p>",
    want: "<p>JAN <b>FEB MAR</b></p>",
    name: "B",
    selection: Range.at("b").atText(2).to("p").toText(4, 2),
  },
];

describe("capture", () => {
  captureTestCases.forEach(({ desc, html, want, selection, name }) => {
    describe(desc, () => {
      let document;
      let range;
      let command;

      beforeAll(() => {
        document = parseDocument(html);
        range = selection.in(document);
        command = Command.createInline(
          range,
          (command) => capture(document, command, range, name),
        );
      });

      it(`works ${desc}`, () => {
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        command.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        command.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});
