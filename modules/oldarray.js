// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

// Maps function `fn` over all elements of multi-dimensional `array`.
export function mapArray(array, fn) {
  if (Array.isArray(array)) {
    return array.map((element) => mapArray(element, fn));
  } else {
    return fn(array);
  }
}

// Creates a multi-dimensional array from the children of `element`.
function createArrayFromChildren(element, depth) {
  if (depth > 0) {
    return Array.from(element.children).map((child) => {
      const head = child.children[0].cloneNode(true);
      const tail = child.children[1];

      return (child.childElementCount === 1)
      ? head
      : [head, ...createArrayFromChildren(tail, depth - 1)];
    });
  } else {
    return [ element ];
  }
}

// Receives an OL or UL.
export function createArrayFromList(ol, depth = 2) {
  return createArrayFromChildren(ol, depth);
}

// Receives a TR.
export function createArrayFromRow(tr) {
  return createArrayFromChildren(tr, 1);
}

// Receives a TABLE.
export function createArrayFromTable(table) {
  return Array.from(table.firstElementChild.children).map(createArrayFromRow);
}

// Dispatches array creation depending on tag.
export function createArrayFromElement(element) {
  switch (element.tagName) {
    case "OL":
      return createArrayFromList(element);
    case "UL":
      return createArrayFromList(element);
    case "TABLE":
      return createArrayFromTable(element);
    case "TR":
      return createArrayFromRow(element);
  }
  throw new Error(`Can't create an array from a ${element.tagName}`);
}

// Returns an LI (or equivalent).
function createItemFromArray(document, array, listName, itemName) {
  const item = document.createElement(itemName);

  if (Array.isArray(array)) {
    const head = array.at(0);
    const tail = array.slice(1);

    item.append(head);
    item.append(createListFromArray(document, tail, listName, itemName));
  } else {
    item.append(array);
  }
  return item;
}

// Returns a list element.
export function createListFromArray(document, array, listName) {
  if (!Array.isArray(array)) {
    throw new Error("Create list must receive an array");
  }

  const list = document.createElement(listName);

  array.forEach((element) => {
    list.append(createItemFromArray(document, element, listName, "li"));
  });
  return list;
}

// Returns an OL.
export function createOrderedListFromArray(document, array) {
  return createListFromArray(document, array, "ol");
}

// Returns a UL.
export function createUnorderedListFromArray(document, array) {
  return createListFromArray(document, array, "ul");
}

// Returns a TD.
export function createDataFromArray(document, array) {
  const data = document.createElement("td");

  if (Array.isArray(array)) {
    array.forEach((element) => {
      data.append(element);
    })
  } else {
    data.append(array);
  }
  return data;
}

// Returns a TR.
export function createRowFromArray(document, array) {
  if (!Array.isArray(array)) {
    throw new Error("Create row must receive an array");
  }

  const row = document.createElement("tr");

  array.forEach((element) => {
    row.append(createDataFromArray(document, element));
  });
  return row;
}

// Returns a TABLE.
export function createTableFromArray(document, array) {
  if (!Array.isArray(array)) {
    throw new Error("Create table must receive an array");
  }

  const table = document.createElement("table");
  const tbody = document.createElement("tbody");

  array.forEach((element) => {
    tbody.append(createRowFromArray(document, element));
  });
  table.append(tbody);
  return table;
}
