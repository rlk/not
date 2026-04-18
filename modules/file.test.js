// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { normalize, parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { File } from "./file.js";
import { indexHTML } from "./index.html.js";

class MockResolvingFileReader {
  constructor() {}
  readAsText(_) {
    this.result = "abc";
    this.onload();
  }
}

class MockRejectingFileReader {
  constructor() {}
  readAsText(_) {
    this.error = new Error("failure");
    this.onerror();
  }
}

describe("file", () => {
  let document;
  let file;


  beforeEach(() => {
    const clickElement = (element) => {
      element.onchange?.({ target: { files: ["foo"] } });
    };

    setParser(new MockDOMParser(undefined, undefined, clickElement));

    document = parseDocument(indexHTML);
    file = new File(document);
  });

  it("reads success", () => {
    globalThis.FileReader = MockResolvingFileReader;

    const promise = file.read();

    expect(promise).resolves.toEqual("abc");
  });

  it("reads failure", () => {
    globalThis.FileReader = MockRejectingFileReader;

    const promise = file.read();

    expect(promise).rejects.toThrow("failure");
  });

  it("writes", () => {
    file.write("data", "export.html");

    const a = document.querySelector("body > a");
    expect(a.href).toMatch(/blob:.*\/[0-9a-f]*/);
    expect(a.download).toEqual("export.html");
  });

  it("names", () => {
    expect(file.name(new Date())).toMatch(/Notes.*.html/);
  });
});
