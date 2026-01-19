// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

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

function isNonEmpty(array) {
  return Array.isArray(array) && array.length > 0;
}

function isListTail(array) {
  return array.length === 2 &&
    (array[1][0].tagName === "OL" ||
      array[1][0].tagName === "UL");
}

function isElement(element, tagName) {
  return element.tagName === tagName;
}

function children(element, tagName) {
  return Array.from(element.children).filter((e) => e.tagName === tagName);
}

//------------------------------------------------------------------------------

// Assumes an LI with one Element child and one optional container child.
function createArrayFromListItem(li, depth) {
  assert(isElement(li, "LI"), "Argument must be an LI");

  const head = li.children[0].cloneNode(true);
  const tail = li.children[1];

  if (tail) {
    return [head, ...createTailFromElement(tail, depth - 1)];
  } else {
    return [head];
  }
}

// Assumes a TD with one Element child and one optional container child.
function createArrayFromTableData(td, depth) {
  assert(isElement(td, "TD"), "Argument must be a TD");

  const head = td.children[0].cloneNode(true);
  const tail = td.children[1];

  if (tail) {
    return [head, ...createTailFromElement(tail, depth - 1)];
  } else {
    return [head];
  }
}

// Returns the head of an array as given by a TR (and its TH).
function createHeadFromTableRow(tr) {
  assert(isElement(tr, "TR"), "Argument must be a TR");

  const th = children(tr, "TH").at(0);

  return th.firstChild.cloneNode(true);
}

// Returns the tail of an array as given by a TR (and its TDs).
function createTailFromTableRow(tr, depth) {
  assert(isElement(tr, "TR"), "Argument must be a TR");

  return children(tr, "TD").map((td) => createArrayFromTableData(td, depth));
}

// Assumes a TR that has one TH child and zero or more TD children.
function createArrayFromRow(tr, depth) {
  assert(isElement(tr, "TR"), "Argument must be a TR");

  const head = createHeadFromTableRow(tr);
  const tail = createTailFromTableRow(tr, depth);

  return [head, ...tail];
}

// Returns the tail of an array as given by a TBODY.
function createTailFromTBody(tbody, depth) {
  assert(isElement(tbody, "TBODY"), "Argument must be a TBODY");

  return children(tbody, "TR").map((tr) => createArrayFromRow(tr, depth));
}

// Returns teh tail of an array as given by a TABLE.
function createTailFromTable(table, depth) {
  assert(isElement(table, "TABLE"), "Argument must be a TABLE");

  const tbody = children(table, "TBODY").at(0);

  return createTailFromTBody(tbody, depth);
}

// Returns the tail of an array as given by an OL.
function createTailFromOrderedList(ol, depth) {
  assert(isElement(ol, "OL"), "Argument must be a OL");

  return children(ol, "LI").map((li) => createArrayFromListItem(li, depth));
}

// Returns the tail of an array as given by a UL.
function createTailFromUnorderedList(ul, depth) {
  assert(isElement(ul, "UL"), "Argument must be a UL");

  return children(ul, "LI").map((li) => createArrayFromListItem(li, depth));
}

// Returns the tail of an array as given by an arbitrary Element.
function createTailFromElement(element, depth) {
  if (depth > 0) {
    switch (element.tagName) {
      case "OL":
        return createTailFromOrderedList(element, depth);
      case "TABLE":
        return createTailFromTable(element, depth);
      case "UL":
        return createTailFromUnorderedList(element, depth);
    }
  }
  return [[element.cloneNode(true)]];
}

//------------------------------------------------------------------------------

function createListItemFromArray(document, array, name) {
  assert(isNonEmpty(array), "Create LI must receive a non-empty array");

  const li = document.createElement("LI");

  li.append(array.at(0));
  if (array.length > 1) {
    li.append(createListFromTail(document, array, name));
  }

  return li;
}

function createListFromTail(document, array, name) {
  assert(isNonEmpty(array), "Create list must receive a non-empty array");

  // If the tail is already a list, there's nothing to do.
  if (isListTail(array)) {
    return array[1][0];
  } else {
    const ul = document.createElement(name);

    array.slice(1).forEach((element) => {
      ul.append(createListItemFromArray(document, element, name));
    });

    return ul;
  }
}

function createDataFromArray(document, array) {
  assert(isNonEmpty(array), "Create TD must receive a non-empty array");

  const td = document.createElement("TD");

  td.append(array.at(0));
  if (array.length > 1) {
    td.append(createListFromTail(document, array, "UL"));
  }

  return td;
}

function createRowFromArray(document, array) {
  assert(isNonEmpty(array), "Create TR must receive a non-empty array");

  const tr = document.createElement("TR");
  const th = document.createElement("TH");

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
  assert(isNonEmpty(array), "Create TBODY must receive a non-empty array");

  const tbody = document.createElement("TBODY");

  array.slice(1).forEach((element) => {
    tbody.append(createRowFromArray(document, element));
  });

  return tbody;
}

function createTableFromTail(document, array) {
  assert(isNonEmpty(array), "Create TABLE must receive a non-empty array");

  const table = document.createElement("TABLE");

  table.append(createTBodyFromTail(document, array));

  return table;
}

//------------------------------------------------------------------------------

export function createArrayFromElement(element, depth = 100) {
  return [undefined, ...createTailFromElement(element, depth)];
}

export function createListFromArray(document, array, name) {
  return createListFromTail(document, array, name);
}

export function createOrderedListFromArray(document, array) {
  return createListFromTail(document, array, "OL");
}

export function createUnorderedListFromArray(document, array) {
  return createListFromTail(document, array, "UL");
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

export function arrayHTML(array) {
  return mapArray(array, (element) => element?.outerHTML);
}
