// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { exportForTesting } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range, toEqualRange } from "./range.js";

const { separate } = exportForTesting;

setParser(new MockDOMParser());

expect.extend({
  toEqualRange,
});

const separateTestCases = [
  {
    desc: "bisect element at left",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    assumeRange: Range.at("img").to("br"),
    expectRange: Range.at("b").toNext(),
  },
  {
    desc: "bisect element in middle",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br></u><u><hr></u>",
    base: (document) => document.body,
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("b").toNext().toNext(),
  },
  {
    desc: "bisect element at right",
    html: "<b><img></b><u><br><hr></u>",
    want: "<b><img></b><u><br><hr></u>",
    base: (document) => document.body,
    assumeRange: Range.at("img").to("hr").toEnd(),
    expectRange: Range.at("b").toEnd(),
  },
  {
    desc: "trisect element A [ B ] C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("img").to("hr"),
    expectRange: Range.at("b").atNext().toNext(),
  },
  {
    desc: "trisect element A [ B ] _",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("img").toEnd(),
    expectRange: Range.at("b").atNext().toEnd(),
  },
  {
    desc: "trisect element _ [ B ] C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img></b><b><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("br").to("hr"),
    expectRange: Range.at("b").toNext(),
  },
  {
    desc: "trisect element _ [ B ] _",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("br").toEnd(),
    expectRange: Range.at("b").toEnd(),
  },
  {
    desc: "trisect element A [ _ ] _",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("hr").atEnd(),
    expectRange: Range.at("b").atEnd(),
  },
  {
    desc: "trisect element A [ _ ] C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br></b><b><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("img"),
    expectRange: Range.at("b").atNext(),
  },
  {
    desc: "trisect element _ [ _ ] C",
    html: "<b><br><br><img><img><hr><hr></b>",
    want: "<b><br><br><img><img><hr><hr></b>",
    base: (document) => document.body,
    assumeRange: Range.at("br"),
    expectRange: Range.at("b"),
  },
  {
    desc: "bisect text at left",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b><b> MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(0).toText(7),
    expectRange: Range.at("b").toNext(),
  },
  {
    desc: "bisect text in middle",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB</b><b> MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4).toText(7),
    expectRange: Range.at("b").atNext().toNext(),
  },
  {
    desc: "bisect text at right",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4).toText(11),
    expectRange: Range.at("b").atNext().toNext(),
  },
  {
    desc: "trisect text A [ B ] C",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB</b><b> MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4).toText(7),
    expectRange: Range.at("b").atNext().toNext(),
  },
  {
    desc: "trisect text A [ B ] _",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4).toText(11),
    expectRange: Range.at("b").atNext().toNext(),
  },
  {
    desc: "trisect text _ [ B ] C",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b><b> MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(0).toText(7),
    expectRange: Range.at("b").toNext(),
  },
  {
    desc: "trisect text _ [ B ] _",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(0).toText(11),
    expectRange: Range.at("b").toNext(),
  },
  {
    desc: "trisect text A [ _ ] _",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(11),
    expectRange: Range.at("b").atNext(),
  },
  {
    desc: "trisect text A [ _ ] C",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN </b><b>FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(4),
    expectRange: Range.at("b").atNext(),
  },
  {
    desc: "trisect text _ [ _ ] C",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB MAR</b>",
    base: (document) => document.body,
    assumeRange: Range.at("b").atText(),
    expectRange: Range.at("b"),
  },
];

describe("document.separate", () => {
  separateTestCases.forEach(
    ({ desc, html, want, base, assumeRange, expectRange }) => {
      describe(desc, () => {
        let document;
        let range;
        let command;

        beforeAll(() => {
          document = parseDocument(html);
          range = assumeRange.in(document);
          command = Command.createInline(
            range,
            (command) => separate(document, command, base(document), range),
          );
        });

        it(`performs ${desc}`, () => {
          expect(document.body.innerHTML).toEqual(want);
          expect(command.getRedoRange()).toEqualRange(expectRange.in(document));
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
    },
  );
});
