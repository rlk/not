import { JSDOM } from 'jsdom'
import { Append, Insert, Remove, Replace } from "./operation.js";

function parseHTML(string) {
  return (new JSDOM(string)).window.document;
}

test('testAppend', () => {
  const document = parseHTML("<p>alpha bravo</p>");
  const parent = document.querySelector("p");
  const child = document.createTextNode(" charlie");

  const operation = new Append(parent, child);

  operation.do();
  expect(parent.outerHTML).toEqual("<p>alpha bravo charlie</p>");

  operation.undo();
  expect(parent.outerHTML).toEqual("<p>alpha bravo</p>");

  operation.do();
  expect(parent.outerHTML).toEqual("<p>alpha bravo charlie</p>");
});

test('testInsert', () => {
  const document = parseHTML("<p><b>alpha</b><i>charlie</i></p>");
  const parent = document.querySelector("p");
  const child = document.createTextNode(" bravo ");
  const sibling = document.querySelector("i");

  const operation = new Insert(parent, child, sibling);

  operation.do();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b> bravo <i>charlie</i></p>");

  operation.undo();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b><i>charlie</i></p>");

  operation.do();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b> bravo <i>charlie</i></p>");
});

test('testRemove', () => {
  const document = parseHTML("<p><b>alpha</b><i>bravo</i></p>");
  const parent = document.querySelector("p");
  const child = document.querySelector("i");

  const operation = new Remove(parent, child);

  operation.do();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b></p>");

  operation.undo();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b><i>bravo</i></p>");

  operation.do();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b></p>");
});

test('testReplace', () => {
  const document = parseHTML("<p><b>alpha</b><i>bravo</i></p>");
  const parent = document.querySelector("p");
  const newChild = document.createTextNode("charlie");
  const oldChild = document.querySelector("i");

  const operation = new Replace(parent, newChild, oldChild);

  operation.do();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b>charlie</p>");

  operation.undo();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b><i>bravo</i></p>");

  operation.do();
  expect(parent.outerHTML).toEqual("<p><b>alpha</b>charlie</p>");
});
