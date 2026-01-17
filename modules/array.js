// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Element } from "@b-fuze/deno-dom";

// This module provides an intermediate data representation that permits HTML
// content to be transformed between lists and tables. It includes a small set
// of functions that operate on this intermediate form.

// This representation uses Arrays with these invariants:
// - Every Array has one head item and zero or more tail items.
// - Every head item is an Element.
// - Every tail item is an Array.

function assert(predicate, message) {
  if (!predicate) {
    throw new Error(message);
  }
}

function isNonEmptyArray(array) {
  return Array.isArray(array) && array.length > 0;
}

function isElement(element, tagName) {
  return element instanceof Element && element.tagName === tagName;
}

export function mapArray(array, fn) {
  if (Array.isArray(array)) {
    return array.map((element) => mapArray(element, fn));
  } else {
    return fn(array);
  }
}

// Assumes an LI with one Element child and one optional container child.
function createArrayFromListItem(li) {
  assert(isElement(li, "LI"), "Array from LI must receive an LI");

  const head = li.children[0];
  const tail = li.children[1];

  if (tail) {
    return [head, ...createArrayFromElement(tail)];
  } else {
    return [head];
  }
}

// Returns the tail of an array as given by a UL.
function createArrayTailFromUnorderedList(ul) {
  assert(isElement(ul, "UL"), "Array from UL must receive a UL");

  return Array.from(ul.querySelectorAll(":scope > LI")).map((li) =>
    createArrayFromListItem(li)
  );
}

// Assumes a TD with one Element child and one optional container child.
function createArrayFromTableData(td) {
  assert(isElement(td, "TD"), "Array from TD must receive a TD");

  const head = td.children[0];
  const tail = td.children[1];

  if (tail) {
    return [head, ...createArrayFromElement(tail)]
  } else {
    return [head];
  }
}

// Returns the head of an array as given by a TR (and its TH).
function createArrayHeadFromTableRow(tr) {
  assert(isElement(tr, "TR"), "Array from TR must receive a TR");

  const th = tr.querySelector(":scope > TH");

  return th.firstChild;
}

// Returns the tail of an array as given by a TR (and its TDs).
function createArrayTailFromTableRow(tr) {
  assert(isElement(tr, "TR"), "Array from TR must receive a TR");

  return Array.from(tr.querySelectorAll(":scope > TD")).map((td) =>
    createArrayFromTableData(td)
  );
}

// Assumes a TR that has one TH child and zero or more TD children.
function createArrayFromRow(tr) {
  assert(isElement(tr, "TR"), "Array from TR must receive a TR");

  const head = createArrayHeadFromTableRow(tr);
  const tail = createArrayTailFromTableRow(tr);

  return [head, ...tail];
}

// Returns the head of an array as given by a THEAD.
function createArrayHeadFromTHead(thead) {
  assert(isElement(thead, "THEAD"), "Array from THEAD must receive a THEAD");

  const th = thead.querySelector(":scope > TR > TH");

  return th.firstChild;
}

// Returns the tail of an array as given by a TBODY.
function createArrayTailFromTBody(tbody) {
  assert(isElement(tbody, "TBODY"), "Array from TBODY must receive a TBODY");

  return Array.from(tbody.querySelectorAll(":scope > TR")).map((tr) =>
    createArrayFromRow(tr)
  );
}

// Assumes a TABLE that has one THEAD child and one TBODY child.
function createArrayFromTable(table) {
  assert(isElement(table, "TABLE"), "Array from TABLE must receive a TABLE");

  const head = createArrayHeadFromTHead(table.querySelector(":scope > THEAD"));
  const tail = createArrayTailFromTBody(table.querySelector(":scope > TBODY"));

  return [head, ...tail];
}

export function createArrayFromElement(element) {
  switch (element.tagName) {
    case "LI":
      return createArrayFromListItem(element);
    case "UL":
      return createArrayTailFromUnorderedList(element);
    case "TABLE":
      return createArrayFromTable(element);
    default:
      return [element];
  }
}

export function createListItemFromArray(document, array) {
  assert(isNonEmptyArray(array), "Create LI must receive a non-empty array");

  const li = document.createElement("li");

  li.append(array.at(0));
  if (array.length > 1) {
    li.append(createUnorderedListFromArrayTail(document, array));
  }

  return li;
}

export function createUnorderedListFromArrayTail(document, array) {
  assert(isNonEmptyArray(array), "Create UL must receive a non-empty array");

  const ul = document.createElement("ul");

  array.slice(1).forEach((element) => {
    ul.append(createListItemFromArray(document, element));
  });

  return ul;
}

function createDataFromArray(document, array) {
  assert(isNonEmptyArray(array), "Create TD must receive a non-empty array");

  const td = document.createElement("td");

  td.append(array.at(0));
  if (array.length > 1) {
    td.append(createUnorderedListFromArrayTail(document, array));
  }

  return td;
}

function createRowFromArray(document, array) {
  assert(isNonEmptyArray(array), "Create TR must receive a non-empty array");

  const tr = document.createElement("tr");
  const th = document.createElement("th");

  const head = array.at(0);
  const tail = array.slice(1);

  th.append(head);
  tr.append(th);

  tail.forEach((element) => {
    tr.append(createDataFromArray(document, element));
  });

  return tr;
}

function createTableHeadFromArrayHead(document, array) {
  assert(isNonEmptyArray(array), "Create THEAD must receive a non-empty array");

  const thead = document.createElement("thead");
  const tr = document.createElement("tr");
  const th = document.createElement("th");

  thead.append(tr);
  tr.append(th);
  th.append(array.at(0));

  return thead;
}

function createTableBodyFromArrayTail(document, array) {
  assert(isNonEmptyArray(array), "Create TBODY must receive a non-empty array");

  const tbody = document.createElement("tbody");

  array.slice(1).forEach((element) => {
    tbody.append(createRowFromArray(document, element));
  });

  return tbody;
}

export function createTableFromArray(document, array) {
  assert(isNonEmptyArray(array), "Create TABLE must receive a non-empty array");

  const table = document.createElement("table");

  table.append(createTableHeadFromArrayHead(document, array));
  table.append(createTableBodyFromArrayTail(document, array));

  return table;
}
