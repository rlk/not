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

// Returns an OL or UL.
export function createListFromArray(array, name) {
}

// Returns a TR.
export function createRowFromArray(array) {
}

// Returns a TABLE.
export function createTableFromArray(array) {
}
