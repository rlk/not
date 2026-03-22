// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeAll, describe, it } from "@std/testing/bdd";
import { release } from "./change.js";
import { Command } from "./command.js";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { Range } from "./range.js";

setParser(new MockDOMParser());

const releaseTestCases = [
  {
    desc: "with an empty range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN <b>FEB</b> MAR",
    name: "B",
    selection: Range.at("b").atText(2),
  },
  {
    desc: "with an inner range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    selection: Range.at("b").atText(0).toText(3),
  },
  {
    desc: "with an outer range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    selection: Range.at("body").atText(4).to("body").toText(0, 2),
  },
  {
    desc: "with a parent range",
    html: "JAN <b>FEB</b> MAR",
    want: "JAN FEB MAR",
    name: "B",
    selection: Range.at("body > b").toNext(),
  },
  {
    desc: "with a styling element at the start",
    html: "<b>JAN FEB MAR</b>",
    want: "JAN <b>FEB MAR</b>",
    name: "B",
    selection: Range.at("b").atText(0).toText(4),
  },
  {
    desc: "with a styling element in the middle",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN</b> FEB <b>MAR</b>",
    name: "B",
    selection: Range.at("b").atText(3).toText(8),
  },
  {
    desc: "with a styling element at the end",
    html: "<b>JAN FEB MAR</b>",
    want: "<b>JAN FEB</b> MAR",
    name: "B",
    selection: Range.at("b").atText(7).toText(11),
  },
  {
    desc: "spanning the start of a styling element",
    html: "JAN <b>FEB MAR</b>",
    want: "JAN FEB <b>MAR</b>",
    name: "B",
    selection: Range.at("body").atText(0).to("b").toText(4),
  },
  {
    desc: "spanning the end of a styling element",
    html: "<b>JAN FEB</b> MAR",
    want: "<b>JAN</b> FEB MAR",
    name: "B",
    selection: Range.at("b").atText(3).to("body").toText(4, 1),
  },
  {
    desc: "with an outer nested styling",
    html: "<b><i>JAN FEB</i></b> <b><u>MAR APR</u></b>",
    want: "<b><i>JAN </i></b><i>FEB</i> <u>MAR</u><b><u> APR</u></b>",
    name: "B",
    selection: Range.at("i").atText(4).to("u").toText(3),
  },
  {
    desc: "with an inner nested styling",
    html: "<i><b>JAN FEB</b></i> <u><b>MAR APR</b></u>",
    want: "<i><b>JAN </b>FEB</i> <u>MAR<b> APR</b></u>",
    name: "B",
    selection: Range.at("i > b").atText(4).to("u > b").toText(3),
  },
];

describe("release", () => {
  releaseTestCases.forEach(({ desc, html, want, selection, name }) => {
    describe(desc, () => {
      let document;
      let range;
      let command;

      beforeAll(() => {
        document = parseDocument(html);
        range = selection.in(document);
        command = Command.createInline(
          range,
          (command) => release(document, command, range, name),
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
