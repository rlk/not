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

//------------------------------------------------------------------------------

// Assumes an LI with one Element child and one optional container child.
function createArrayFromListItem(li, depth) {
  assert(isElement(li, "LI"), "Array from LI must receive an LI");

  const head = li.children[0];
  const tail = li.children[1];

  if (tail) {
    return [head, ...createTailFromElement(tail, depth - 1)];
  } else {
    return [head];
  }
}

// Assumes a TD with one Element child and one optional container child.
function createArrayFromTableData(td, depth) {
  assert(isElement(td, "TD"), "Array from TD must receive a TD");

  const head = td.children[0];
  const tail = td.children[1];

  if (tail) {
    return [head, ...createTailFromElement(tail, depth - 1)];
  } else {
    return [head];
  }
}

// Returns the head of an array as given by a TR (and its TH).
function createHeadFromTableRow(tr) {
  assert(isElement(tr, "TR"), "Array from TR must receive a TR");

  const th = tr.querySelector(":scope > TH");

  return th.firstChild;
}

// Returns the tail of an array as given by a TR (and its TDs).
function createTailFromTableRow(tr, depth) {
  assert(isElement(tr, "TR"), "Array from TR must receive a TR");

  return Array.from(tr.querySelectorAll(":scope > TD")).map((td) =>
    createArrayFromTableData(td, depth)
  );
}

// Assumes a TR that has one TH child and zero or more TD children.
function createArrayFromRow(tr, depth) {
  assert(isElement(tr, "TR"), "Array from TR must receive a TR");

  const head = createHeadFromTableRow(tr);
  const tail = createTailFromTableRow(tr, depth);

  return [head, ...tail];
}

// Returns the tail of an array as given by a TBODY.
function createTailFromTBody(tbody, depth) {
  assert(isElement(tbody, "TBODY"), "Array from TBODY must receive a TBODY");

  return Array.from(tbody.querySelectorAll(":scope > TR")).map((tr) =>
    createArrayFromRow(tr, depth)
  );
}

// Returns teh tail of an array as given by a TABLE.
function createTailFromTable(table, depth) {
  assert(isElement(table, "TABLE"), "Array from TABLE must receive a TABLE");

  return createTailFromTBody(table.querySelector(":scope > TBODY"), depth);
}

// Returns the tail of an array as given by a UL.
function createTailFromUnorderedList(ul, depth) {
  assert(isElement(ul, "UL"), "Array from UL must receive a UL");

  return Array.from(ul.querySelectorAll(":scope > LI")).map((li) =>
    createArrayFromListItem(li, depth)
  );
}

function createTailFromElement(element, depth) {
  if (depth > 0) {
    switch (element.tagName) {
      case "TABLE":
        return createTailFromTable(element, depth);
      case "UL":
        return createTailFromUnorderedList(element, depth);
    }
  }
  return [[element]];
}

//------------------------------------------------------------------------------

function createListItemFromArray(document, array) {
  assert(isNonEmptyArray(array), "Create LI must receive a non-empty array");

  const li = document.createElement("li");

  li.append(array.at(0));
  if (array.length > 1) {
    li.append(createUnorderedListFromTail(document, array));
  }

  return li;
}

function createUnorderedListFromTail(document, array) {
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
    td.append(createUnorderedListFromTail(document, array));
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

function createTBodyFromTail(document, array) {
  assert(isNonEmptyArray(array), "Create TBODY must receive a non-empty array");

  const tbody = document.createElement("tbody");

  array.slice(1).forEach((element) => {
    tbody.append(createRowFromArray(document, element));
  });

  return tbody;
}

function createTableFromTail(document, array) {
  assert(isNonEmptyArray(array), "Create TABLE must receive a non-empty array");

  const table = document.createElement("table");

  table.append(createTBodyFromTail(document, array));

  return table;
}

//------------------------------------------------------------------------------

export function createArrayFromElement(element, depth = 100) {
  return [undefined, ...createTailFromElement(element, depth)];
}

export function createUnorderedListFromArray(document, array) {
  return createUnorderedListFromTail(document, array);
}

export function createTableFromArray(document, array) {
  return createTableFromTail(document, array);
}

export function mapArray(array, fn) {
  if (Array.isArray(array)) {
    return array.map((element) => mapArray(element, fn));
  } else {
    return fn(array);
  }
}
