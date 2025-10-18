function splitElementNode(document, command, { node, index }) {
  const parent = node.parentNode;
  const parentIndex = Array.from(parent.childNodes).indexOf(node);

  if (index == 0) {
    return { node: parent, index: parentIndex };
  }
  if (index == node.childNodes.length) {
    return { node: parent, index: parentIndex + 1 };
  }

  const before = document.createElement(node.nodeName);
  const after = document.createElement(node.nodeName);

  const beforeNodes = Array.from(node.childNodes).slice(0, index);
  const afterNodes = Array.from(node.childNodes).slice(index);

  beforeNodes.map((child) => {
    command.remove(node, child);
    command.append(before, child);
  });
  afterNodes.map((child) => {
    command.remove(node, child);
    command.append(after, child);
  });

  command.insert(parent, before, node);
  command.insert(parent, after, node);
  command.remove(parent, node);

  return { node: parent, index: parentIndex + 1 };
}

function splitTextNode(document, command, { node, index }) {
  const parent = node.parentNode;
  const parentIndex = Array.from(parent.childNodes).indexOf(node);

  if (index == 0) {
    return { node: parent, index: parentIndex };
  }
  if (index == node.textContent.length) {
    return { node: parent, index: parentIndex + 1 };
  }

  const left = document.createTextNode(
    node.textContent.substring(0, index),
  );
  const right = document.createTextNode(
    node.textContent.substring(index),
  );

  command.insert(parent, left, node);
  command.insert(parent, right, node);
  command.remove(parent, node);

  return { node: parent, index: parentIndex + 1 };
}

export function split(document, command, base, point) {
  while (point.node != base) {
    switch (point.node.nodeType) {
      case 1:
        point = splitElementNode(document, command, point);
        break;
      case 3:
        point = splitTextNode(document, command, point);
        break;
    }
  }
  return point;
}

function surroundInElementNode(document, command, base, start, end, name) {
  start = split(document, command, base, start);
  end = split(document, command, base, end);

  const sibling = base.childNodes[end.index] ?? null;
  const children = Array.from(base.childNodes).slice(
    start.index,
    end.index,
  );

  const node = document.createElement(name);
  command.insert(base, node, sibling);

  children.map((child) => {
    command.remove(base, child);
    command.append(node, child);
  });
}

function surroundInTextNode(document, command, base, start, end, name) {
  const parent = base.parentNode;

  const a = base.textContent.substring(0, start.index);
  const b = base.textContent.substring(start.index, end.index);
  const c = base.textContent.substring(end.index);

  if (a !== "") {
    command.insert(parent, document.createTextNode(a), base);
  }
  if (b !== "") {
    const outer = document.createElement(name);
    const inner = document.createTextNode(b);
    command.insert(parent, outer, base);
    command.append(outer, inner);
  }
  if (c !== "") {
    command.insert(parent, document.createTextNode(c), base);
  }
  command.remove(parent, base);
}

export function surround(document, command, base, start, end, name) {
  switch (base.nodeType) {
    case 1:
      surroundInElementNode(document, command, base, start, end, name);
      break;
    case 3:
      surroundInTextNode(document, command, base, start, end, name);
      break;
  }
}

export function nodeToString(n, i = "") {
  return !n
    ? `${i}${n}\n`
    : `${i}${n.nodeType} ${n.nodeName} [${n.nodeValue || ""}]\n` +
      Array.from(n.childNodes).map((c) => nodeToString(c, i + `  `)).join(``);
}
