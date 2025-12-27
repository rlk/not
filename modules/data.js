// Copyright 2025 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

import { Note } from "./note.js";

export class Data {
  constructor(document, storage, selection) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.searchElement = undefined;
    this.resultsElement = undefined;
    this.createElement = undefined;
    this.backKeyStack = [];
    this.foreKeyStack = [];

    this.#setup();
    this.lucky("Untitled"); // TODO: Recall the user's last-viewed note.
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
  #setup() {
    this.searchElement = this.document.querySelector("#search");
    this.resultsElement = this.document.querySelector("#results");
    this.createElement = this.document.querySelector("#create");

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
          this.createAsync();
        } else {
          this.blur();
        }
      }
    });

    // Perform a search each time the Search bar changes.
    search.addEventListener("input", (event) => {
      create.firstElementChild.textContent = event.target.value.trim();
      this.showCreate();
      this.search();
    });

    create.firstElementChild.addEventListener("click", (_) => {
      this.createAsync();
    });
  }

  showCreate() {
    this.createElement.hidden = this.createElement.textContent.length == 0;
  }

  hideCreate() {
    this.createElement.hidden = true;
  }

  // Updates the document with the contents of the note and activates it.
  #load(note) {
    this.backKeyStack.push(note.key);
    Note.load(this.document, note);
    this.selection.reset();
    this.blur();
    return note;
  }

  // Activates the Search bar.
  focus() {
    this.searchElement.focus();
    this.showCreate();
    this.selection.blur();
  }

  // Deactivate the Search bar.
  blur() {
    this.searchElement.blur();
    this.hideCreate();
    this.selection.focus();
  }

  // Creates a search result list item that can load its keyed data.
  createResult(key) {
    const item = this.document.createElement("li");

    item.append(key);
    item.addEventListener("click", (_) => {
      this.storage.getAsync(key).then((note) => this.#load(note));
    });
    return item;
  }

  // Creates a list of search results.
  showResults(results) {
    const newChildren = results.slice(0, 9).map((result) =>
      this.createResult(result)
    );
    this.resultsElement.replaceChildren(...newChildren);
  }

  // Searches the database for `text` and passes the ranked results to `update`.
  searchAndRank(text, update) {
    const words = text.split(/\s+/);
    const total = words.length;
    const score = new Map();

    let count = 0;
    words.forEach((word) => {
      this.storage.search(word.toLowerCase(), (results) => {
        results.forEach((result) => {
          if (score.has(result.key)) {
            score.set(result.key, result.score + score.get(result.key));
          } else {
            score.set(result.key, result.score);
          }
        });
        count++;
        if (update) {
          update(
            [...score].sort((x, y) => y[1] - x[1]).map((x) => x[0]),
            count,
            total,
          );
        }
      });
    });
  }

  // Searches the database the search bar text and displays the ranked results.
  search() {
    const text = this.searchElement.value.trim();
    if (text.length > 0) {
      this.searchAndRank(text, (results) => this.showResults(results));
    }
  }

  // Triggers the loading of one of the items in the results list.
  select(index) {
    if (this.resultsElement.children[index]) {
      this.resultsElement.children[index].dispatchEvent(new Event("click"));
    }
  }

  // Promises to create a new Note with heading taken from the Search bar.
  createAsync() {
    if (this.createElement.firstElementChild.textContent.length > 0) {
      const note = Note.newEmpty(
        this.createElement.firstElementChild.textContent,
      );
      return this.storage.putAsync(note).then((_) => this.#load(note));
    } else {
      return Promise.resolve();
    }
  }

  // Searches the database for `text` and loads the highest ranking result.
  // If no match exists then a new note is created with key `text`. (For now.)
  lucky(text) {
    let lucky;
    this.searchAndRank(text, (results, count, total) => {
      if (results.length > 0) {
        lucky = results[0];
      }
      if (lucky && count === total) {
        this.storage.getAsync(lucky).then((note) => {
          if (note) {
            this.#load(note);
          } else {
            this.#load(Note.newEmpty(text));
          }
        });
      } else {
        this.#load(Note.newEmpty(text));
      }
    });
  }

  // Promises to pop the back stack, load, and return the note given there.
  goBackAsync() {
    if (this.backKeyStack.length > 0) {
      return this.storage.getAsync(this.backKeyStack.pop())
        .then((note) => this.#load(note));
    } else {
      return this.lucky("Untitled");
    }
  }

  // Promises to store the current Note.
  storeAsync() {
    if (this.document.querySelector("main").children.length > 0) {
      return this.storage.putAsync(Note.of(this.document.body.outerHTML));
    } else {
      return Promise.resolve();
    }
  }

  // Renames the Note in respons to a change to the root item text.
  // TODO: confirm that no collision occurs (and that the note has a key)
  rename() {
    if (this.backKeyStack.length > 0) {
      this.storage.deleteAsync(this.backKeyStack.pop())
        .then(() => this.storeAsync())
        .then((key) => key && this.backKeyStack.push(key))
        .then(() => this.search());
    }
  }

  // Deletes the Note in respons to a deletion of the root item.
  delete() {
    this.confirmDelete(() => {
      this.document.querySelector("main").replaceChildren();

      if (this.backKeyStack.length > 0) {
        const key = this.backKeyStack.pop();
        this.storage.deleteAsync(key)
          .then(() => this.purgeHistory(key))
          .then(() => this.goBackAsync())
          .then(() => this.search());
      }
    });
  }

  // Confirms a deletion.
  confirmDelete(then) {
    if (
      confirm([
        "Deleting the root item will delete this Note ‼️",
        "This cannot be undone.",
        "Proceed?",
      ].join("\n"))
    ) {
      then();
    }
  }

  // Removes all instances of `key` from the history and eleminates repeats.
  purgeHistory(key) {
    let a = this.backKeyStack;
    a = a.filter((x) => x !== key);
    a = a.filter((x, i) => i === 0 || x !== a[i - 1])
    this.backKeyStack = a;
  }
}
