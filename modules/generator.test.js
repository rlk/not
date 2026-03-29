// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { expect } from "@std/expect";
import { beforeEach, describe, it } from "@std/testing/bdd";
import { parseDocument, setParser } from "./document.js";
import { MockDOMParser } from "./document.mock.js";
import { generateArticles } from "./generator.js";
import { indexHTML } from "./index.html.js";
import { MockStorage } from "./storage.mock.js";

setParser(new MockDOMParser());

describe("generator", () => {
  let document;
  let storage;

  beforeEach(() => {
    document = parseDocument(indexHTML);
    storage = new MockStorage();
  });

  it("generates requested article count", async () => {
    await generateArticles(document, storage, 3, 5);

    expect(storage.meta.size === 3);
    expect(storage.data.size === 3);
  });

  it("generates requested item count", async () => {
    await generateArticles(document, storage, 3, 5);

    expect(storage.data.get(1).match(/<li>/g).length).toBe(5);
    expect(storage.data.get(2).match(/<li>/g).length).toBe(5);
    expect(storage.data.get(3).match(/<li>/g).length).toBe(5);
  });
});
