import { beforeAll, describe, it } from "@std/testing/bdd";
import { DOMParser } from "@b-fuze/deno-dom";
import { expect } from "@std/expect";
import {
  Append,
  Assign,
  Command,
  Insert,
  Remove,
  Replace,
} from "./operation.js";

const parser = new DOMParser();

const operationTestCases = [
  {
    desc: "Append",
    html: "<p>JAN FEB</p>",
    want: "<p>JAN FEB MAR</p>",
    make: (document) =>
      new Append(
        document.querySelector("p"),
        document.createTextNode(" MAR"),
      ),
    match: /parent.*JAN FEB.*child.*MAR/s,
  },
  {
    desc: "Insert",
    html: "<p><b>JAN</b><i>MAR</i></p>",
    want: "<p><b>JAN</b> FEB <i>MAR</i></p>",
    make: (document) =>
      new Insert(
        document.querySelector("p"),
        document.createTextNode(" FEB "),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*MAR.*child.*FEB.*sibling.*MAR/s,
  },
  {
    desc: "Remove",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b></p>",
    make: (document) =>
      new Remove(
        document.querySelector("p"),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*FEB.*child.*FEB.*sibling.*null/s,
  },
  {
    desc: "Replace",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b>MAR</p>",
    make: (document) =>
      new Replace(
        document.querySelector("p"),
        document.createTextNode("MAR"),
        document.querySelector("i"),
      ),
    match: /parent.*JAN.*FEB.*newChild.*MAR.*oldChild.*FEB/s,
  },
  {
    desc: "Assign",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      new Assign(
        document.querySelector("i").firstChild,
        "MAR",
      ),
    match: /node.*FEB.*newValue.*MAR.*oldValue.*FEB/s,
  },
];

describe("operation", () => {
  operationTestCases.forEach(({ desc, html, want, make, match }) => {
    describe(desc, () => {
      let document;
      let operation;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        operation = make(document);
      });

      it(`writes to a string ${desc}`, () => {
        expect(operation.toString('test')).toMatch(match);
      });


      it(`performs ${desc}`, () => {
        operation.do();
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        operation.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        operation.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});

const operationCommandTestCases = [
  {
    desc: "Command.append",
    html: "<p>JAN FEB</p>",
    want: "<p>JAN FEB MAR</p>",
    make: (document) =>
      (new Command()).append(
        document.querySelector("p"),
        document.createTextNode(" MAR"),
      ),
  },
  {
    desc: "Command.insert",
    html: "<p><b>JAN</b><i>MAR</i></p>",
    want: "<p><b>JAN</b> FEB <i>MAR</i></p>",
    make: (document) =>
      (new Command()).insert(
        document.querySelector("p"),
        document.createTextNode(" FEB "),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Command.remove",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b></p>",
    make: (document) =>
      (new Command()).remove(
        document.querySelector("p"),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Command.replace",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b>MAR</p>",
    make: (document) =>
      (new Command()).replace(
        document.querySelector("p"),
        document.createTextNode("MAR"),
        document.querySelector("i"),
      ),
  },
  {
    desc: "Command.assign",
    html: "<p><b>JAN</b><i>FEB</i></p>",
    want: "<p><b>JAN</b><i>MAR</i></p>",
    make: (document) =>
      (new Command()).assign(
        document.querySelector("i").firstChild,
        "MAR",
      ),
  },
];

describe("operation Command", () => {
  operationCommandTestCases.forEach(({ desc, html, want, make }) => {
    describe(desc, () => {
      let document;
      let operation;

      beforeAll(() => {
        document = parser.parseFromString(html, "text/html");
        operation = make(document);
      });

      it(`performs ${desc}`, () => {
        expect(document.body.innerHTML).toEqual(want);
      });

      it(`reverts ${desc}`, () => {
        operation.undo();
        expect(document.body.innerHTML).toEqual(html);
      });

      it(`repeats ${desc}`, () => {
        operation.do();
        expect(document.body.innerHTML).toEqual(want);
      });
    });
  });
});
