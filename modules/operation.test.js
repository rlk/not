import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import { Append, Assign, Insert, Remove, Replace } from "./operation.js";

const parser = new DOMParser();

const operationTestCases = [
  {
    desc: "Append",
    html: "<p>JAN FEB</p>",
    want: "<p>JAN FEB MAR</p>",
    make: () =>
      new Append(
        document.querySelector("p"),
        document.createTextNode(" MAR"),
      ),
  },
  {
    desc: "Insert",
    html: "<p><b>JAN</b><i>MAR</i></p>",
    want: "<p><b>JAN</b> FEB <i>MAR</i></p>",
    make: () =>
      new Insert(
        document.querySelector("p"),
        document.createTextNode(" FEB "),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Remove",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b></p>",
    make: () =>
      new Remove(
        document.querySelector("p"),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Replace",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b>MAR</p>",
    make: () =>
      new Replace(
        document.querySelector("p"),
        document.createTextNode("MAR"),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Assign",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b><i>MAR</i></p>",
    make: () =>
      new Assign(
        document.querySelector("i").firstChild,
        "MAR",
      ),
  },
];

describe("operation", () => {
  operationTestCases.forEach(({ desc, html, want, make }) => {
    describe(desc, () => {
      let operation;

      beforeAll(() => {
        globalThis.document = parser.parseFromString(html, "text/html");
        operation = make();
      });

      it(`makes the expected change ${desc}`, () => {
        operation.do();
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts the change ${desc}`, () => {
        operation.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats the expected change ${desc}`, () => {
        operation.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});
