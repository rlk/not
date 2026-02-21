// Copyright 2026 Robert Kooima
//
// This file is licensed under the MIT License; see LICENSE for details.

function isFunctionKeyDown(event) {
  return event.type === "keydown" && event.key.match(/F\d+/);
}

class Tool {
  constructor(document, storage, selection, data, id) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.data = data;

    this.inputElement = document.getElementById(id);
    this.inputElement.focus ??= () => {};
    this.inputElement.blur ??= () => {};
  }

  isActive() {
    return this.document.activeElement === this.inputElement;
  }

  focus() {
    this.selection.blur();
    this.inputElement.focus();
  }

  blur() {
    this.inputElement.blur();
    this.selection.focus();
  }
}

class Search extends Tool {
  constructor(document, storage, selection, data) {
    super(document, storage, selection, data, "search");

    this.formElement = document.getElementById("search-form");
    this.createElement = document.getElementById("create");
    this.resultsElement = document.getElementById("results");

    this.createElement.addEventListener("click", this);
    this.inputElement.addEventListener("input", this);
    this.inputElement.addEventListener("keydown", this);
    this.formElement.addEventListener("submit", this);
  }

  handlesEvent(event) {
    if (isFunctionKeyDown(event)) {
      return false;
    } else {
      return event.target?.closest("header");
    }
  }

  handleEvent(event) {
    switch (event.type) {
      case "click":
        this.click(event);
        break;
      case "input":
        this.input(event);
        break;
      case "keydown":
        this.keydown(event);
        break;
      case "submit":
        this.submit(event);
        break;
      default:
        break;
    }
  }

  click(_) {
    if (this.createElement.firstElementChild.textContent.length > 0) {
      this.data.createAsync(this.createElement.firstElementChild.textContent);
    }
  }

  input(event) {
    const value = event.target.value.trim();
    this.createElement.firstElementChild.textContent = value;
    this.showCreate();
  }

  keydown(event) {
    if (event.metaKey && event.key === "Enter") {
      if (this.createElement.firstElementChild.textContent.length > 0) {
        this.data.createAsync(this.createElement.firstElementChild.textContent);
      }
    }

    if (event.metaKey && event.key === "s") {
      this.blur();
      this.selection.focus();
      event.preventDefault();
    }
  }

  select(index) {
    if (this.resultsElement.children[index]) {
      this.resultsElement.children[index].dispatchEvent(new Event("click"));
    }
  }

  submit(event) {
    if (this.inputElement.value === "") {
      this.#showResults([]);
      this.hideCreate();
    } else {
      this.data.searchAsync(
        this.inputElement.value?.trim(),
        (results) => this.#showResults(results),
      );
    }
    event.preventDefault();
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

  showCreate() {
    this.createElement.hidden = this.createElement.textContent.length == 0;
  }

  hideCreate() {
    this.createElement.hidden = true;
  }

  focus() {
    this.showCreate();
    super.focus();
  }

  blur() {
    this.hideCreate();
    super.blur();
  }
}

class Attribute extends Tool {
  constructor(document, storage, selection, editor, data) {
    super(document, storage, selection, data, "attribute");

    this.selection = selection;
    this.editor = editor;

    this.formElement = document.getElementById("attribute-form");
    this.footerElement = document.querySelector("footer");
    this.targetElement = undefined;
    this.targetRange = undefined;

    this.inputElement.addEventListener("keydown", this);
    this.formElement.addEventListener("submit", this);
    this.formElement.addEventListener("focusin", this);
  }

  handlesEvent(event) {
    return event.target?.closest("footer");
  }

  handleEvent(event) {
    switch (event.type) {
      case "keydown":
        this.keydown(event);
        break;
      case "submit":
        this.submit(event);
        break;
      case "focusin":
        this.focusin(event);
        break;
      case "focusout":
        this.focusout(event);
        break;
      default:
        break;
    }
  }

  keydown(event) {
    if (event.type === "keydown" && event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      this.formElement.requestSubmit();
    }
  }

  submit(event) {
    const value = this.inputElement.value;

    event.preventDefault();

    if (this.targetElement && this.targetElement.tagName === "A") {
      this.editor.attribute(this.targetRange, this.targetElement, "href", value);
    }
  }

  showEditor(element, range) {
    this.inputElement.value = element.getAttribute("href");
    this.targetElement = element;
    this.targetRange = range;
    this.footerElement.hidden = false;
  }

  hideEditor(element) {
    this.footerElement.hidden = true;
  }

  focusin() {
    console.log("tools.attribute focusin");
  }

  focusout() {
    console.log("tools.attribute focusout");
  }
}

export class Tools {
  constructor(document, storage, selection, editor, data) {
    this.document = document;
    this.storage = storage;
    this.selection = selection;
    this.editor = editor;
    this.data = data;

    this.search = new Search(document, storage, selection, data);
    this.attribute = new Attribute(document, storage, selection, editor, data);

    this.data.refresh = () => {
      this.search.blur();
      this.attribute.blur();
      selection.refresh();
      editor.refresh();
    };
  }
}
