// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Note } from "./note.js";

export class Data {
  constructor(document, storage, selection) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.search = undefined;
    this.results = undefined;
    this.create = undefined;

    this.setup();
  }

  // Is this keydown event for the search box? Otherwise it's for the outliner.
  searchKey(event) {
    if (event.key.match(/F\d+/)) {
      return false;
    }
    if (event.metaKey && event.key === "s") {
      return false;
    }
    return true;
  }

  // Configures data search and select event handling on the current DOM.
  setup() {
    this.search = this.document.querySelector("#search");
    this.results = this.document.querySelector("#results");
    this.create = this.document.querySelector("#create");

    const stopEventTypes = [
      "compositionstart",
      "compositionend",
      "beforeinput",
      "focusout",
      "focusin",
      "cut",
      "copy",
      "paste",
    ];

    // Search has default behavior. Stop events from bubbling to the outliner.
    stopEventTypes.forEach((type) => {
      search.addEventListener(type, (event) => {
        event.stopPropagation();
      });
    });

    // But do allow Function key press events to bubble to the outliner.
    search.addEventListener("keydown", (event) => {
      if (this.searchKey(event)) {
        event.stopPropagation();
      }
      if (event.key === "Enter") {
        if (event.metaKey) {
          this.doCreate();
        } else {
          this.blur();
        }
      }
    });

    // Perform a search each time the Search bar changes.
    search.addEventListener("input", (event) => {
      create.firstChild.textContent = event.target.value.trim();
      this.showCreate();
      this.doSearch(event.target.value.split(/\s+/));
    });
  }

  // Activate the Search bar.
  focus() {
    if (search) {
      search.focus();
    }
    this.showCreate();
  }

  // Deactivate the Search bar.
  blur() {
    if (search) {
      search.blur();
    }
    this.hideCreate();
  }

  // Creates a search result list item that can load its keyed data.
  createResult([key, _]) {
    const item = this.document.createElement("li");

    item.append(key);
    item.addEventListener("click", (_) => {
      this.storage.get(key, (note) => {
        Note.load(this.document, note);
        this.selection.reset();
        this.blur();
      });
    });
    return item;
  }

  // Creates a list of search results, sorted by decreasing score.
  showResults(results) {
    results.sort((a, b) => b[1] - a[1]);

    const newChildren = results.slice(0, 10).map((result) =>
      this.createResult(result)
    );
    this.results.replaceChildren(...newChildren);
  }

  // Searches the database for each given word and merges the scored results.
  doSearch(words) {
    const merged = new Map();
    words.forEach((word) => {
      this.storage.search(word.toLowerCase(), (results) => {
        results.forEach((result) => {
          if (merged.has(result.key)) {
            merged.set(result.key, result.score + merged.get(result.key));
          } else {
            merged.set(result.key, result.score);
          }
        });
        this.showResults([...merged]);
      });
    });
  }

  // Triggers the loading of one of the items in the results list.
  doSelect(index) {
    if (this.results.children[index]) {
      this.results.children[index].dispatchEvent(new Event("click"));
    }
  }

  // Creates a new Note with title taken from the Search bar.
  doCreate() {
    console.log(`"${this.create.firstChild.textContent}"`);
  }

  showCreate() {
    if (this.create) {
      this.create.hidden = this.create.textContent.length == 0;
    }
  }

  hideCreate() {
    if (this.create) {
      this.create.hidden = true;
    }
  }
}
