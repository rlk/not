// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { MockDOMParser } from "./document.mock.js";
import {
  isEditable,
  isList,
  isSelectable,
  nextMatch,
  nextMatches,
  nodeToString,
  normalizeNode,
  normalizeNodes,
  previousMatches,
  siblingNodes,
  siblings,
  toEqualDocument,
} from "./document.js";

expect.extend({
  toEqualDocument,
});

const parser = new MockDOMParser();

function parse(html) {
  return new MockDOMParser().parseFromString(html, "text/html");
}

describe("document", () => {
  const html = `
    <ol>
      <li id="a"><p contenteditable="plaintext-only">a</p>
        <ol>
          <li id="aa"><p contenteditable="plaintext-only">aa</p></li>
          <li id="ab"><p contenteditable="plaintext-only">ab</p></li>
          <li id="ac"><p contenteditable="plaintext-only">ac</p></li>
        </ol>
      </li>
      <li id="b"><p contenteditable="plaintext-only">b</p>
        <ol>
          <li id="ba"><p contenteditable="plaintext-only">ba</p></li>
          <li id="bb"><p contenteditable="plaintext-only">bb</p></li>
          <li id="bc"><p contenteditable="plaintext-only">bc</p></li>
        </ol>
      </li>
      <li id="c"><p contenteditable="plaintext-only">c</p>
        <ol>
          <li id="ca"><p contenteditable="plaintext-only">ca</p></li>
          <li id="cb"><p contenteditable="plaintext-only">cb</p></li>
          <li id="cc"><p contenteditable="plaintext-only">cc</p></li>
        </ol>
      </li>
    </ol>
  `;
  let document;

  beforeEach(() => {
    document = parse(html);
  });

  it("recognizes editable", () => {
    const element = document.querySelector("#a");
    const parent = element.parentElement;
    const child = element.firstChild;

    expect(isEditable(element)).toBe(false);
    expect(isEditable(parent)).toBe(false);
    expect(isEditable(child)).toBe(true);
  });

  it("recognizes list", () => {
    const element = document.querySelector("#a");
    const parent = element.parentElement;
    const child = element.firstChild;

    expect(isList(element)).toBe(false);
    expect(isList(parent)).toBe(true);
    expect(isList(child)).toBe(false);
  });

  it("recognizes selectable", () => {
    const element = document.querySelector("#a");
    const parent = element.parentElement;
    const child = element.firstChild;

    expect(isSelectable(element)).toBe(true);
    expect(isSelectable(parent)).toBe(false);
    expect(isSelectable(child)).toBe(false);
  });

  it("element after null is null", () => {
    expect(nextMatch(null, isSelectable)).toBe(null);
  });

  it("matches forward", () => {
    const elements = Array.from(
      nextMatches(document.querySelector("#a"), isSelectable),
    );

    expect(elements.length).toBe(11);
    expect(elements[0]).toBe(document.querySelector("#aa"));
    expect(elements[1]).toBe(document.querySelector("#ab"));
    expect(elements[2]).toBe(document.querySelector("#ac"));
    expect(elements[3]).toBe(document.querySelector("#b"));
    expect(elements[4]).toBe(document.querySelector("#ba"));
  });

  it("matches backward", () => {
    const elements = Array.from(
      previousMatches(document.querySelector("#cc"), isSelectable),
    );

    expect(elements.length).toBe(11);
    expect(elements[0]).toBe(document.querySelector("#cb"));
    expect(elements[1]).toBe(document.querySelector("#ca"));
    expect(elements[2]).toBe(document.querySelector("#c"));
    expect(elements[3]).toBe(document.querySelector("#bc"));
    expect(elements[4]).toBe(document.querySelector("#bb"));
  });

  it("enumerates siblings", () => {
    const elements = Array.from(
      siblings(document.querySelector("#a"), document.querySelector("#c")),
    );

    expect(elements.length).toBe(2);
    expect(elements[0]).toBe(document.querySelector("#a"));
    expect(elements[1]).toBe(document.querySelector("#b"));
  });

  it("enumerates sibling nodes", () => {
    const nodes = Array.from(
      siblingNodes(document.querySelector("#a"), document.querySelector("#c")),
    );

    expect(nodes.length).toBe(4);
    expect(nodes[0]).toBe(document.querySelector("#a"));
    expect(nodes[1].nodeValue).toMatch(/\s+/);
    expect(nodes[2]).toBe(document.querySelector("#b"));
    expect(nodes[3].nodeValue).toMatch(/\s+/);
  });
});

describe("normalization", () => {
  const initialHTML = `
    <ol>
      <li><p style="mid"><i>NICE</i> <b>GOOD</b></p></li>
      <div>BAD</div>
    </ol>
  `;
  const similarHTML = `
    <ol><li><p style="mid"><i>NICE</i> <b>GOOD</b></p></li><div>BAD</div></ol>
  `;
  const cleanedHTML = `
    <ol><li><p contenteditable="plaintext-only"><i>NICE</i> <b>GOOD</b></p></li></ol>
  `;

  let initialDocument;
  let similarDocument;
  let cleanedDocument;

  beforeEach(() => {
    initialDocument = parse(initialHTML);
    similarDocument = parse(similarHTML);
    cleanedDocument = parse(cleanedHTML);
  });

  it("compares documents", () => {
    expect(initialDocument).toEqualDocument(similarDocument);
    expect(initialDocument).not.toEqualDocument(cleanedDocument);
  });

  it("throws mismatched documents", () => {
    expect(() => expect(initialDocument).toEqualDocument(cleanedDocument))
      .toThrow(/to equal/);
    expect(() => expect(initialDocument).not.toEqualDocument(similarDocument))
      .toThrow(/to not equal/);
  });

  it("normalizes a node", () => {
    expect(normalizeNode(initialDocument).outerHTML)
      .toEqual(cleanedDocument.outerHTML);
  });

  it("normalizes nodes", () => {
    const initial = Array.from(initialDocument.querySelector("ol").childNodes);
    const cleaned = Array.from(cleanedDocument.querySelector("ol").childNodes);
    const result = normalizeNodes(initial);

    expect(result.map((e) => e.outerHTML))
      .toEqual(cleaned.map((e) => e.outerHTML));
  });
});

describe("nodeToString", () => {
  it("writes a node", () => {
    const document = parser.parseFromString("<b>JAN</b>", "text/html");
    const got = nodeToString(document.body);
    expect(got).toMatch(/BODY.*B.*text.*JAN/s);
  });

  it("writes null", () => {
    const document = parser.parseFromString("<b>JAN</b>", "text/html");
    const got = nodeToString(document.body.firstChild.nextSibling);
    expect(got).toMatch(/null/s);
  });
});
