// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

function createArrayFromChildren(element) {
  if (element) {
    return Array.from(element.children).map((child) => {
      const head = child.children[0].cloneNode(true);
      const tail = child.children[1];

      return (child.childElementCount === 1)
        ? head
        : [head, ...createArrayFromChildren(tail)];
    });
  }
  return [];
}

// Receives an OL or UL.
export function createArrayFromList(ol) {
  return createArrayFromChildren(ol);
}

// Receives a TR.
export function createArrayFromRow(tr) {
  return createArrayFromChildren(tr);
}

// Receives a TABLE.
export function createArrayFromTable(table) {
  return Array.from(table.firstElementChild.children).map(createArrayFromRow);
}

// Returns an LI (or equivalent).
export function createItemFromArray(document, array, listName, itemName) {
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

// Returns an OL (or equivalent).
export function createListFromArray(document, array, listName) {
  const list = document.createElement(listName);

  if (Array.isArray(array)) {
    array.forEach((element) => {
      list.append(createItemFromArray(document, element, listName, "li"));
    });
  } else {
    list.append(createItemFromArray(document, array, listName, "li"));
  }
  return list;
}

// Returns a TR.
export function createRowFromArray(document, array) {
  const row = document.createElement("tr");

  if (Array.isArray(array)) {
    array.forEach((element) => {
      row.append(createItemFromArray(document, element, "tr", "td"));
    });
  } else {
    row.append(createItemFromArray(document, array, "tr", "td"));
  }
  return row;
}

// Returns a TABLE.
export function createTableFromArray(document, array) {
  const table = document.createElement("table");
  const tbody = document.createElement("tbody");

  if (Array.isArray(array)) {
    array.forEach((element) => {
      tbody.append(createRowFromArray(document, element));
    });
  } else {
    tbody.append(createRowFromArray(document, array));
  }
  table.append(tbody);
  return table;
}
