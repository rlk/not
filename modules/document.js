// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export const headingSelector = "h1, h2, h3, h4, h5, h6";
// export const selectableSelector = "article, li, td, th, tr";
export const selectableSelector = "article, li, td, th";
export const contenteditableSelector = "[contenteditable]";
export const editableSelector = "h1, h2, h3, h4, h5, h6, p";
export const structureSelector = "ol, ul, table";
export const rootSelector = "article";

export const rootTag = "ARTICLE";

export const allowedTags = new Set([
  "ARTICLE",
  "B",
  "BODY",
  "EM",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "HTML",
  "I",
  "LI",
  "MAIN",
  "OL",
  "P",
  "STRONG",
  "TABLE",
  "TBODY",
  "TD",
  "TH",
  "TR",
  "UL",
]);

export const editableTags = new Set([
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "P",
]);

export const headingTags = new Set([
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
]);

export const listTags = new Set([
  "OL",
  "UL",
]);

export const selectableTags = new Set([
  "ARTICLE",
  "LI",
  "TD",
  "TH",
  // "TR",
]);

export function isInMain(element) {
  return element?.closest("main");
}

export function isInTable(element) {
  return element?.closest(structureSelector)?.tagName === "TABLE";
}

export function isSelectable(element) {
  return selectableTags.has(element?.nodeName);
}

export function isList(element) {
  return listTags.has(element?.nodeName);
}

export function isEditable(element) {
  return element?.attributes?.getNamedItem("contenteditable") !== null;
}

// Generates a sibling Node iterable from `first` ending before `last`.
export function* siblingNodes(first, last) {
  let currentNode = first;
  while (currentNode && currentNode !== last) {
    yield currentNode;
    currentNode = currentNode.nextSibling;
  }
}

// Generates a sibling Element iterable from `first` ending before `last`.
export function* siblings(firstElement, nextElement) {
  let currentElement = firstElement;
  while (currentElement && currentElement !== nextElement) {
    yield currentElement;
    currentElement = currentElement.nextElementSibling;
  }
}

// Returns a list of the anscestors of `node`, highest first, including `node`.
function getAncestors(node) {
  return node ? getAncestors(node.parentElement).concat([node]) : [];
}

// Returns the lowest common ancestor of two nodes, or `undefined`.
function findCommonAncestorNode(aNode, bNode) {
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
export function findCommonAncestorElement(aNode, bNode) {
  const ancestor = findCommonAncestorNode(aNode, bNode);
  if (ancestor?.nodeType === 3) {
    return ancestor.parentNode;
  } else {
    return ancestor;
  }
}

// Returns the lowest ancestor with `name`, or `undefined`.
export function findNamedAncestor(node, name) {
  return (node.nodeType === 3 ? node.parentElement : node).closest(name);
}

// Finds the next depth-first element in the DOM.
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

// Finds the previous depth-first element in the DOM.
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

// Finds the next depth-first element for which the matcher returns true.
export function nextMatch(element, matcher) {
  let current = nextElement(element);
  while (current && !matcher(current)) {
    current = nextElement(current);
  }
  return current;
}

// Finds the previous depth-first element for which the matcher returns true.
export function previousMatch(element, matcher) {
  let current = previousElement(element);
  while (current && !matcher(current)) {
    current = previousElement(current);
  }
  return current;
}

// Generates a list of the next matching elements.
export function* nextMatches(element, matcher) {
  let current = nextMatch(element, matcher);
  while (current) {
    yield current;
    current = nextMatch(current, matcher);
  }
}

// Generates a list of the previous matching elements.
export function* previousMatches(element, matcher) {
  let current = previousMatch(element, matcher);
  while (current) {
    yield current;
    current = previousMatch(current, matcher);
  }
}

export function goSouth(current) {
  const parent = current.parentElement;
  const uncle = parent.nextElementSibling;
  const i = Array.from(parent.children).indexOf(current);

  if (uncle) {
    return uncle.children[i];
  } else {
    return null;
  }
}

export function goNorth(current) {
  const parent = current.parentElement;
  const uncle = parent.previousElementSibling;
  const i = Array.from(parent.children).indexOf(current);

  if (uncle) {
    return uncle.children[i];
  } else {
    return null;
  }
}

export function goWest(current) {
  return current.previousElementSibling ?? current;
}

export function goEast(current) {
  return current.nextElementSibling ?? current;
}

function hasEditableTag(node) {
  return node.nodeType === 1 && editableTags.has(node.tagName);
}

function hasEditableAncestor(node) {
  if (node) {
    if (hasEditableTag(node)) {
      return true;
    } else {
      return hasEditableAncestor(node.parentElement);
    }
  } else {
    return false;
  }
}

function isGood(node) {
  if (node.nodeType === 1) {
    return allowedTags.has(node.tagName);
  }
  if (node.nodeType === 3) {
    return hasEditableAncestor(node) || !node.nodeValue.match(/^\s*$/);
  }
}

function isBad(node) {
  return !isGood(node);
}

function clone(node) {
  return node.cloneNode(true);
}

export function normalize(node, forStorage = false) {
  Array.from(node.childNodes).filter(isBad).forEach((child) => {
    node.removeChild(child);
  });
  Array.from(node.childNodes).forEach((child) => {
    normalize(child, forStorage);
  });

  if (node.nodeType === 1) {
    node.getAttributeNames().forEach((attr) => node.removeAttribute(attr));
  }
  if (node.nodeType === 1 && hasEditableTag(node) && !forStorage) {
    node.setAttribute("contenteditable", "plaintext-only");
  }
  return node;
}

// Compares Nodes while ignoring whitespace and attributes.
export function areEquivalentNodes(a, b) {
  if (a.nodeType === 1 && b.nodeType === 1) {
    if (a.tagName === b.tagName) {
      if (a.childNodes.length === b.childNodes.length) {
        for (let i = 0; i < a.childNodes.length; i++) {
          if (!areEquivalentNodes(a.childNodes[i], b.childNodes[i])) {
            return false;
          }
        }
        return true;
      }
    }
  }
  if (a.nodeType === 3 && b.nodeType === 3) {
    if (a.nodeValue === b.nodeValue) {
      return true;
    }
  }
  return false;
}

// Normalizes the given node, returning a modified copy.
export function normalizeNode(node, forStorage = false) {
  return normalize(clone(node), forStorage);
}

// Filters and normalizes the given node list, returning a modified copy.
export function normalizeNodes(nodes) {
  return Array.from(nodes).filter(isGood).map(clone).map(normalize);
}

// Returns a normalized version of an HTML string.
export function normalizeHTML(html) {
  return html.replace(/>\s+</g, "><").trim();
}

// Compare normalized HTML strings to give actionable messages.
function matchHTML(got, want) {
  const a = normalizeHTML(got);
  const b = normalizeHTML(want);
  if (a === b) {
    return { message: () => `Expected\n${a}\nto not equal\n${b}`, pass: true };
  } else {
    return { message: () => `Expected\n${a}\nto equal\n${b}`, pass: false };
  }
}

// Custom Document matcher for use with Deno expect.extend.
export function toEqualDocument(context, want) {
  return matchHTML(context.value.body.outerHTML, want.body.outerHTML);
}

// Custom HTML matcher for use with Deno expect.extend.
export function toEqualHTML(context, want) {
  return matchHTML(context.value, want);
}

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeName} ${n.nodeValue ? `"${n.nodeValue}"` : ""}\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}
