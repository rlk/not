// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { beforeEach, describe, it } from "@std/testing/bdd";
import { Storage } from "./storage.js";

describe("Storage", () => {
  let storage;

  beforeEach(() => {
    storage = new Storage();
  });

  it("do", () => {
    storage.put("JAN", 31);
    storage.put("FEB", 28);

    storage.get("JAN", (value) => console.log(value));
    storage.get("FEB", (value) => console.log(value));
  });
});
