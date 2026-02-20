// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

export class Tools {
  constructor(document, storage, selection, editor, data) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.editor = editor;
    this.data = data;

    this.headformElement = undefined;
    this.footformElement = undefined;
    this.searchElement = undefined;
    this.resultsElement = undefined;
    this.createElement = undefined;

    this.#setup();

    this.data.refresh = () => {
      selection.refresh();
      editor.refresh();
      this.blur();
    }
  }

  #setup() {
    this.headformElement = this.document.querySelector("#header-form");
    this.footformElement = this.document.querySelector("#footer-form");
    this.searchElement = this.document.querySelector("#search");
    this.resultsElement = this.document.querySelector("#results");
    this.createElement = this.document.querySelector("#create");
    this.attributeElement = this.document.querySelector("#attribute");

    this.headformElement.addEventListener("submit", this);
    this.footformElement.addEventListener("submit", this);

    this.searchElement.addEventListener("compositionstart", this);
    this.searchElement.addEventListener("compositionend", this);
    this.searchElement.addEventListener("beforeinput", this);
    this.searchElement.addEventListener("focusout", this);
    this.searchElement.addEventListener("focusin", this);
    this.searchElement.addEventListener("cut", this);
    this.searchElement.addEventListener("copy", this);
    this.searchElement.addEventListener("paste", this);
    this.searchElement.addEventListener("input", this);
    this.searchElement.addEventListener("keydown", this);

    this.createElement.addEventListener("click", this);

    this.attributeElement.addEventListener("compositionstart", this);
    this.attributeElement.addEventListener("compositionend", this);
    this.attributeElement.addEventListener("beforeinput", this);
    this.attributeElement.addEventListener("focusout", this);
    this.attributeElement.addEventListener("focusin", this);
    this.attributeElement.addEventListener("cut", this);
    this.attributeElement.addEventListener("copy", this);
    this.attributeElement.addEventListener("paste", this);
    this.attributeElement.addEventListener("input", this);
    this.attributeElement.addEventListener("keydown", this);

    // These are unfortunately missing from deno-dom.
    this.searchElement.focus ??= () => {};
    this.searchElement.blur ??= () => {};
  }

  handleEvent(event) {
    if (event.target === this.attributeElement) {
      if (
        event.type === "keydown" && event.key === "Enter" && !event.shiftKey
      ) {
        event.preventDefault();
        this.footformElement.requestSubmit();
      }
      event.stopPropagation();
      return;
    }
    switch (event.type) {
      case "compositionstart":
        return this.stop(event);
      case "compositionend":
        return this.stop(event);
      case "beforeinput":
        return this.stop(event);
      case "focusout":
        return this.stop(event);
      case "focusin":
        return this.stop(event);
      case "cut":
        return this.stop(event);
      case "copy":
        return this.stop(event);
      case "paste":
        return this.stop(event);
      case "input":
        return this.input(event);
      case "submit":
        if (event.target === this.headformElement) {
          return this.submitSearch(event);
        }
        if (event.target === this.footformElement) {
          return this.submitAttribute(event);
        }
        break;
      case "keydown":
        return this.keydown(event);
      case "click":
        return this.click(event);
    }
  }

  stop(event) {
    event.stopPropagation();
  }

  input(event) {
    this.createElement.firstElementChild.textContent = event.target.value
      .trim();
    this.showCreate();
  }

  submitSearch(event) {
    event.preventDefault();

    if (this.searchElement.value === "") {
      this.#showResults([]);
      this.hideCreate();
    } else {
      this.data.searchAsync(
        this.searchElement.value?.trim(),
        (results) => this.#showResults(results),
      );
    }
  }

  submitAttribute(event) {
    event.preventDefault();
    console.log(this.attributeElement.value);
  }

  keydown(event) {
    if (event.key.match(/F\d+/) === null) {
      event.stopPropagation();
    }

    if (event.key === "Enter") {
      if (event.metaKey) {
        if (this.createElement.firstElementChild.textContent.length > 0) {
          this.data.createAsync(
            this.createElement.firstElementChild.textContent,
          );
        }
      }
    }

    if (event.key === "s" && event.metaKey) {
      event.preventDefault();
      this.blur();
    }
  }

  click(_) {
    if (this.createElement.firstElementChild.textContent.length > 0) {
      this.data.createAsync(this.createElement.firstElementChild.textContent);
    }
  }

  showCreate() {
    this.createElement.hidden = this.createElement.textContent.length == 0;
  }

  hideCreate() {
    this.createElement.hidden = true;
  }

  // Activates the search bar.
  focus() {
    this.searchElement.focus();
    this.showCreate();
    this.selection.blur();
  }

  // Deactivates the search bar.
  blur() {
    this.searchElement.blur();
    this.hideCreate();
    this.selection.focus();
  }

  // Creates a search result list item that can load its keyed data.
  #createResult(key) {
    const item = this.document.createElement("li");

    item.append("…");
    item.addEventListener("click", (_) => {
      this.data.loadAsync(key);
    });
    this.storage.getAsync(key).then((note) => {
      item.textContent = note.blurb;
    });
    return item;
  }

  // Creates a list of search results.
  #showResults(results) {
    while (this.resultsElement.hasChildNodes()) {
      this.resultsElement.removeChild(this.resultsElement.lastChild);
    }
    results.slice(0, 9).forEach((result) => {
      this.resultsElement.append(this.#createResult(result));
    });
  }

  // Triggers the loading of one of the items in the results list.
  select(index) {
    if (this.resultsElement.children[index]) {
      this.resultsElement.children[index].dispatchEvent(new Event("click"));
    }
  }
}
