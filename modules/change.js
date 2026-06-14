// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Range } from "./range.js";
import { Point } from "./point.js";
import {
  findCommonAncestorElement,
  findNamedAncestor,
  nodeToString,
  siblingNodes,
  monolithicTags,
} from "./document.js";

export const exportForTesting = { coalesce, separate };

// Clones `node` and moves some of the children of `node` into the new instance.
function divideElement(command, node, childNodes) {
  const next = node.cloneNode();
  command.insert(node.parentNode, next, node);
  childNodes.map((child) => {
    command.remove(node, child);
    command.append(next, child);
  });
  return next;
}

// Eliminates all `name` nodes in the tree rooted at `node` by replacing
// each node with its children. `name` is a nodeName like 'B' or '#text'.
function purge(command, node, name) {
  Array.from(node.childNodes).map((child) => {
    purge(command, child, name);
  });
  if (node.nodeName === name) {
    const parent = node.parentNode;
    const sibling = node.nextSibling;
    Array.from(node.childNodes).map((child) => {
      command.remove(node, child);
      command.insert(parent, child, sibling);
    });
    command.remove(parent, node);
  }
}

// Returns true if `a` and `b` may be coalesced.
function similar(a, b) {
  return a && b && a.nodeName === b.nodeName &&
    !monolithicTags.has(a.nodeName);
}


// Return true if `a` is an empty or empty-looking Element.
function empty(a) {
  if (a && a.nodeType === 1) {
    if (monolithicTags.has(a.nodeName)) {
      return false;
    }
    if (a.hasChildNodes() === false) {
      return true;
    }
    // if (a.textContent.trim() === "") {
    //   return true;
    // }
  }
  return false;
}

function coalesceNext(command, node, range) {
  const next = node.nextSibling;

  if (node.nodeType === 1) {
    if (range.at.container === next) {
      range = range.withAt(range.at.withContainer(node));
    }
    if (range.to.container === next) {
      range = range.withTo(range.to.withContainer(node));
    }
    Array.from(next.childNodes).map((child) => {
      command.remove(next, child);
      command.append(node, child);
    });
  }

  if (node.nodeType === 3) {
    if (range.at.container === next) {
      range = range.withAt(
        Point.of(range.at.reference + node.nodeValue.length, node),
      );
    }
    if (range.to.container === next) {
      range = range.withTo(
        Point.of(range.to.reference + node.nodeValue.length, node),
      );
    }
    command.assign(node, node.nodeValue + next.nodeValue);
  }

  command.remove(next.parentNode, next);

  return range;
}

// Eliminate an empty node while working to preserve the selection range.
function coalesceEmpty(command, node, range) {
  if (range.at.reference === node) {
    range = range.withAt(Point.of(node.nextSibling, node.parentNode));
  }
  if (range.to.reference === node) {
    range = range.withTo(Point.of(node.nextSibling, node.parentNode));
  }

  command.remove(node.parentNode, node);

  return Range.of(
    Point.atLeaf(range.at.reference, range.at.container),
    Point.atLeaf(range.to.reference, range.to.container),
  );
}

// Coalesces any similar nodes, among `node`, its next siblings, and children.
//
// Coalesce siblings before children because joining child lists might reveal
// more opportunities to coalesce.
function coalesce(command, node, range) {
  let curr = node.firstChild;
  while (curr) {
    const next = curr.nextSibling;
    if (empty(curr)) {
      range = coalesceEmpty(command, curr, range);
    }
    curr = next;
  }

  // Merge the current node with its sibling.
  while (similar(node, node.nextSibling)) {
    range = coalesceNext(command, node, range);
  }

  // Loop instead of map to allow sibling list changes during recursion.
  for (let child = node.firstChild; child; child = child.nextSibling) {
    range = coalesce(command, child, range);
  }

  // if (empty(node)) {
  //   range = coalesceEmpty(command, node, range);
  // }

  return range;
}

/*
// Coalesces any similar nodes, among `node`, its next siblings, and children.
function coalesce(command, node, range) {
  while (similar(node, node.nextSibling)) {
    const next = node.nextSibling;
    if (node.nodeType === 1) {
      if (range.at.container === next) {
        range = range.withAt(range.at.withContainer(node));
      }
      if (range.to.container === next) {
        range = range.withTo(range.to.withContainer(node));
      }
      Array.from(next.childNodes).map((child) => {
        command.remove(next, child);
        command.append(node, child);
      });
    }
    if (node.nodeType === 3) {
      if (range.at.container === next) {
        range = range.withAt(
          Point.of(range.at.reference + node.nodeValue.length, node),
        );
      }
      if (range.to.container === next) {
        range = range.withTo(
          Point.of(range.to.reference + node.nodeValue.length, node),
        );
      }
      command.assign(node, node.nodeValue + next.nodeValue);
    }
    command.remove(next.parentNode, next);
  }

  // Loop instead of map to allow sibling list changes during recursion.
  for (let child = node.firstChild; child; child = child.nextSibling) {
    range = coalesce(command, child, range);
  }
  return range;
}
*/
// Splits a single element node at both the start and end of a range within it,
// replacing it with as many as three new element nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisectElementNode(command, { at, to }) {
  const container = at.container;
  const parent = container.parentNode;
  const sibling = container.nextSibling;

  const a = Array.from(siblingNodes(container.firstChild, at.reference));
  const b = Array.from(siblingNodes(at.reference, to.reference));
  const c = Array.from(siblingNodes(to.reference, null));

  let _Node = null;
  let bNode = null;
  let cNode = null;

  if (a.length > 0) {
    _Node = divideElement(command, container, a);
  }
  if (b.length > 0) {
    bNode = divideElement(command, container, b);
  }
  if (c.length > 0) {
    cNode = divideElement(command, container, c);
  }
  command.remove(parent, container);

  return Range.of(
    Point.of(bNode || cNode || sibling, parent),
    Point.of(cNode || sibling, parent),
  );
}

// Splits a single text node at both the start and end of a range within it,
// replacing it with as many as three new text nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisectTextNode(document, command, { at, to }) {
  const container = at.container;
  const parent = container.parentNode;
  const sibling = container.nextSibling;

  const a = container.nodeValue.substring(0, at.reference);
  const b = container.nodeValue.substring(at.reference, to.reference);
  const c = container.nodeValue.substring(to.reference);

  let aNode = null;
  let bNode = null;
  let cNode = null;

  if (a.length > 0) {
    aNode = document.createTextNode(a);
    command.insert(parent, aNode, container);
  }
  if (b.length > 0) {
    bNode = document.createTextNode(b);
    command.insert(parent, bNode, container);
  }
  if (c.length > 0) {
    cNode = document.createTextNode(c);
    command.insert(parent, cNode, container);
  }
  command.remove(parent, container);

  return Range.of(
    Point.of(bNode || cNode || sibling, parent),
    Point.of(cNode || sibling, parent),
  );
}

// Splits a single node at both the start and end of a range within it,
// replacing it with as many as three new nodes.
//
// Returns the range containing the resulting nodes relative their parent.
function trisect(document, command, range) {
  if (range.at.container.nodeType === 1) {
    return trisectElementNode(command, range);
  } else {
    return trisectTextNode(document, command, range);
  }
}

// Splits a node tree at both the start and end of a range, iterating from the
// leaves of each end point of the range up to the base node, which is assumed
// to fully contain the range.
//
// The base is the highest node whose children are split, but which does not
// itself split. This may be a common ancestor of the end points, the parent
// of an element to be modified, or a combination of these.
//
// The resulting tree is semantically identical, but contains a separate
// subtree suitable for further editing (styling, duplication, deletion, etc).
//
// Returns the range covering the separated middle of the resulting tree.
// The base node is container of both end points of this range.
function separate(document, command, base, range) {
  while (range.at.container !== base || range.to.container !== base) {
    if (range.at.container === range.to.container) {
      range = trisect(document, command, range);
    } else {
      if (range.at.container !== base) {
        range = range.withAt(
          trisect(document, command, Range.of(range.at)).at,
        );
      }
      if (range.to.container !== base) {
        range = range.withTo(
          trisect(document, command, Range.of(range.to)).to,
        );
      }
    }
  }
  return range;
}

// Modifies the document by separating the given range, capturing its boundary,
// applying a modifying action, reconstructing the boundary, and coalescing any
// similar nodes that have resulted.
//
// Returns the range covering the modification.
function modify(document, command, range, base, action) {
  range = separate(document, command, base, range);

  const next = range.to.reference;
  const prev = range.at.reference
    ? range.at.reference.previousSibling
    : range.at.container.lastChild;

  action(range);

  const result = Range.of(
    Point.atLeaf(prev ? prev.nextSibling : base.firstChild, base),
    Point.atLeaf(next, base),
  );
  return coalesce(command, range.at.container, result);
}

// Replaces the contents of `range` with `nodes`.
// Assumes `range` and `nodes` are both flat Text nodes
//
// Returns the range covering the replacement.
function replaceTextNode(command, range, ...nodes) {
  const text = range.at.container.nodeValue;
  const cut = range.to.reference - range.at.reference;

  const a = text.substring(0, range.at.reference);
  const b = nodes.map((n) => n.nodeValue).join("");
  const c = text.substring(range.to.reference);

  command.assign(range.at.container, a + b + c, text);

  const result = Range.of(
    range.at,
    range.to.withReference(range.to.reference - cut + b.length),
  );
  return coalesce(command, range.at.toElement().parentElement, result);
}

// Replaces the contents of `range` with `nodes`.
// Assumes `nodes` are not already part of the DOM.
//
// Returns the range covering the replacement.
function replaceElement(document, command, range, ...nodes) {
  return modify(
    document,
    command,
    range,
    findCommonAncestorElement(
      range.at.container,
      range.to.container,
    ),
    (range) => {
      const parent = range.at.container;
      const children = Array.from(range.siblingNodes());

      nodes.forEach((node) => {
        command.insert(parent, node, range.to.reference);
      });
      children.map((child) => {
        command.remove(parent, child);
      });
    },
  );
}

// Replaces the contents of `range` with `nodes`.
// If `node` is empty then replace is effectively delete.
//
// Returns the range covering the replacement.
export function replace(document, command, range, ...nodes) {
  if (range.isInText() && nodes.every((n) => n.nodeType === 3)) {
    return replaceTextNode(command, range, ...nodes);
  } else {
    return replaceElement(document, command, range, ...nodes);
  }
}

// Separates the given range and wraps it in a `name` element.
// Removes any redundant `name` elements from within the range.
//
// If `selector` is defined, separate to the first selected ancestor.
// Else, separate to the common ancestor.
//
// Returns the range covering the new element.
export function capture(document, command, range, name, selector) {
  return modify(
    document,
    command,
    range,
    selector
      ? findNamedAncestor(range.at.container, selector)
      : findCommonAncestorElement(
        range.at.container,
        range.to.container,
      ),
    (range) => {
      if (!range.isEmpty()) {
        const children = Array.from(range.siblingNodes());
        const parent = range.at.container;
        const target = document.createElement(name);

        command.insert(parent, target, range.to.reference);
        children.forEach((child) => {
          command.remove(parent, child);
          command.append(target, child);
        });
        children.forEach((child) => {
          purge(command, child, name);
        });
      }
    },
  );
}

// Separates the given range and purges it of all `name` elements.
//
// If either end point lives within a `name` element, then be sure that the
// separation base contains it. Otherwise, take each end point at face value.
//
// Returns the range covering the released nodes.
export function release(document, command, range, name) {
  return modify(
    document,
    command,
    range,
    findCommonAncestorElement(
      findNamedAncestor(range.at.container, name)?.parentNode ||
        range.at.container,
      findNamedAncestor(range.to.container, name)?.parentNode ||
        range.to.container,
    ),
    (range) => {
      const children = Array.from(range.siblingNodes());

      children.forEach((child) => {
        purge(command, child, name);
      });
    },
  );
}

// Creates a new `name` element and moves the contents of `element` into it.
//
// Returns the range covering the new element.
export function rename(document, command, element, name) {
  const target = document.createElement(name);
  const parent = element.parentNode;
  const children = Array.from(element.childNodes);

  for (const attribute of element.attributes) {
    target.setAttribute(attribute.name, attribute.value);
  }

  command.insert(parent, target, element);
  children.forEach((child) => {
    command.remove(element, child);
    command.append(target, child);
  });
  command.remove(parent, element);

  return Range.over(target);
}
