// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeName} ${n.nodeValue ? `"${n.nodeValue}"` : ""}\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}

// Generates a sibling iteration starting at `first` and ending before `last`.
export function* siblings(first, last) {
  let current = first;
  while (current && current !== last) {
    yield current;
    current = current.nextSibling;
  }
}

// Returns a list of the anscestors of `node`, highest first, including `node`.
function getAncestors(node) {
  return node ? getAncestors(node.parentNode).concat([node]) : [];
}

// Returns the lowest common ancestor of two nodes, or `undefined`.
function findCommonAncestor(aNode, bNode) {
  const a = getAncestors(aNode);
  const b = getAncestors(bNode);
  let ancestor;
  while (a.length > 0 && b.length > 0 && a[0] === b[0]) {
    ancestor = a.shift();
    ancestor = b.shift();
  }
  return ancestor;
}

// Returns the lowest common element ancestor of two nodes, or `undefined`.
export function findCommonElementAncestor(aNode, bNode) {
  const ancestor = findCommonAncestor(aNode, bNode);
  if (ancestor?.nodeType === 3) {
    return ancestor.parentNode;
  } else {
    return ancestor;
  }
}

// Return the lowest ancestor with `name`, or `undefined`.
export function findNamedAncestor(node, name) {
  if (node.nodeType === 1) {
    return node.closest(name);
  } else {
    return node.parentNode.closest(name);
  }
}

function nextElement(element) {
  if (!element) {
    return null;
  }
  if (element.firstElementChild) {
    return element.firstElementChild;
  }
  for (
    let current = element;
    current && current.tagName !== "BODY";
    current = current.parentElement
  ) {
    if (current.nextElementSibling) {
      return current.nextElementSibling;
    }
  }
  return null;
}

function previousElement(element) {
  if (!element || !element.parentElement) {
    return null;
  }
  if (element.previousElementSibling) {
    let last = element.previousElementSibling;
    while (last.lastElementChild) {
      last = last.lastElementChild;
    }
    return last;
  }
  return element.parentElement;
}

export function nextMatch(element, matcher) {
  let current = nextElement(element);
  while (current && !matcher(current)) {
    current = nextElement(current);
  }
  return current;
}

export function previousMatch(element, matcher) {
  let current = previousElement(element);
  while (current && !matcher(current)) {
    current = previousElement(current);
  }
  return current;
}
