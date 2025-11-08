// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeAll, describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import { DOMParser } from "@b-fuze/deno-dom";
import { nodeToString } from "./document.js";

const parser = new DOMParser();

describe("document", () => {
  it("writes a node to a string", () => {
        const document = parser.parseFromString("<b>JAN</b>", "text/html");
        const got = nodeToString(document.body);
        expect(got).toMatch(/BODY.*B.*text.*JAN/s);
  });

  it("writes null to a string", () => {
        const document = parser.parseFromString("<b>JAN</b>", "text/html");
        const got = nodeToString(document.body.firstChild.nextSibling);
        expect(got).toMatch(/null/s);
  });
});
