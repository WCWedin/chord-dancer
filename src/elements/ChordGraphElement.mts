import { ChordHelper } from "../core/ChordHelper.mjs";
import { defineElement } from "../core/dom.mjs";
import type { Chord } from "../core/types.mjs";
import { type ChordCollectionElement, initChordCollectionElement } from "./ChordCollectionElement.mjs";
import { initChordPreviewElement, type ChordPreviewElement } from "./ChordPreviewElement.mjs";
import { type OctaveControlElement, initOctaveControlElement } from "./OctaveControlElement.mjs";

export class ChordGraphElement extends HTMLElement {
    #root?: number;
    #third?: number;
    #fifth?: number;
    #octave: number = 0;

    #currentChordCollection: ChordCollectionElement;
    #raiseRootCollection: ChordCollectionElement;
    #lowerRootCollection: ChordCollectionElement;
    #raiseThirdCollection: ChordCollectionElement;
    #lowerThirdCollection: ChordCollectionElement;
    #raiseFifthCollection: ChordCollectionElement;
    #lowerFifthCollection: ChordCollectionElement;
    #chordPreview: ChordPreviewElement;

    #octaveControl: OctaveControlElement;

    static observedAttributes = ["root", "third", "fifth", "octave"];

    constructor() {
        super();

        const graph = this.attachShadow({ mode: "closed" });

        { // Add styles.
            const style = new CSSStyleSheet();
            style.insertRule(`
            :host > * {
                display: table;
                border-spacing: 0.75em;

                & > * {
                    display: table-row;

                    & > * {
                        display: table-cell;
                        vertical-align: middle;
                        width: var(--chord-width);
                        height: 6em;
                    }
                }
            }`);
            style.insertRule(`
            chord-collection {
                border: var(--border);
                border-radius: var(--border-radius);
                background-color: var(--button-background-color);
                padding: 0 0.25em;
            }`);
            style.insertRule(`
            chord-collection {
                border: var(--border);
                border-radius: var(--border-radius);
                background-color: var(--button-background-color);
                padding: 0 0.25em;
            }`);
            style.insertRule(`
            chord-collection::part(button),
            octave-control::part(button) {
                margin: 0.25em 0;
                width: 100%;
            }`);
            style.insertRule(`
            chord-collection::part(button) {
                border: 0;
                line-height: 0.9em;
                text-align: left;
                cursor: pointer;
                background-color: transparent;
            }`);
            graph.adoptedStyleSheets = [style];
        }

        { // Add table.
            const table = graph.appendChild(document.createElement("div"));

            { // Add top-level event handlers.
                table.addEventListener("chordPushed", (event) => this.dispatchEvent(new CustomEvent<Chord>(
                    "chordPicked",
                    {
                        bubbles: true,
                        detail: event.detail
                    }
                )));
                table.addEventListener("octaveIncreased", () => {
                    ++this.#octave;
                    this.setAttribute("octave", this.#octave.toString());
                    this.#dispatchOctaveChange();
                });
                table.addEventListener("octaveDecreased", () => {
                    --this.#octave;
                    this.setAttribute("octave", this.#octave.toString());
                    this.#dispatchOctaveChange();
                });
            }

            const octaveControlExportedParts = "button, button:panel-button";
            const chordCollectionExportedParts = "button";

            { // Add top row.
                const topRow = table.appendChild(document.createElement("div"));

                this.#lowerRootCollection = topRow.appendChild(document.createElement("chord-collection"));
                this.#lowerRootCollection.setAttribute("exportparts", chordCollectionExportedParts);
                this.#lowerRootCollection.setAttribute("title", "lower root");

                this.#currentChordCollection = topRow.appendChild(document.createElement("chord-collection"));
                this.#currentChordCollection.setAttribute("exportparts", chordCollectionExportedParts);
                this.#currentChordCollection.setAttribute("title", "invert");

                this.#raiseRootCollection = topRow.appendChild(document.createElement("chord-collection"));
                this.#raiseRootCollection.setAttribute("exportparts", chordCollectionExportedParts);
                this.#raiseRootCollection.setAttribute("title", "raise root");
            }

            { // Add middle row.
                const middleRow = table.appendChild(document.createElement("div"));
                this.#lowerThirdCollection = middleRow.appendChild(document.createElement("chord-collection"));
                this.#lowerThirdCollection.setAttribute("exportparts", chordCollectionExportedParts);
                this.#lowerThirdCollection.setAttribute("title", "lower third");

                this.#chordPreview = middleRow.appendChild(document.createElement("chord-preview"));

                this.#raiseThirdCollection = middleRow.appendChild(document.createElement("chord-collection"));
                this.#raiseThirdCollection.setAttribute("exportparts", chordCollectionExportedParts);
                this.#raiseThirdCollection.setAttribute("title", "raise third");
            }

            { // Add bottom row.
                const bottomRow = table.appendChild(document.createElement("div"));
                this.#lowerFifthCollection = bottomRow.appendChild(document.createElement("chord-collection"));
                this.#lowerFifthCollection.setAttribute("exportparts", chordCollectionExportedParts);
                this.#lowerFifthCollection.setAttribute("title", "lower fifth");

                this.#octaveControl = bottomRow.appendChild(document.createElement("octave-control"));
                this.#octaveControl.setAttribute("exportparts", octaveControlExportedParts);

                this.#raiseFifthCollection = bottomRow.appendChild(document.createElement("chord-collection"));
                this.#raiseFifthCollection.setAttribute("exportparts", chordCollectionExportedParts);
                this.#raiseFifthCollection.setAttribute("title", "raise fifth");
            }
        }
    }

    attributeChangedCallback(name: string, oldValue: string, newValue: string) {
        if (oldValue === newValue) return;

        if (name === "root") {
            this.#root = parseInt(newValue);
            this.#updateChords();
        }
        if (name === "third") {
            this.#third = parseInt(newValue);
            this.#updateChords();
        }
        if (name === "fifth") {
            this.#fifth = parseInt(newValue);
            this.#updateChords();
        }
        if (name === "octave") {
            this.#octave = parseInt(newValue);
            this.#updateOctave();
            this.#updateChords();
        }
    }

    #updateChordElement(chordElement: ChordCollectionElement | ChordPreviewElement, root: number, third: number, fifth: number, octave: number) {
        chordElement.setAttribute("root", root.toString());
        chordElement.setAttribute("third", third.toString());
        chordElement.setAttribute("fifth", fifth.toString());
        chordElement.setAttribute("octave", octave.toString());
    }

    #updateChords() {
        if (this.#root === undefined
            || this.#third === undefined
            || this.#fifth === undefined
            || this.#octave === undefined) return;

        this.#updateChordElement(this.#currentChordCollection, this.#root, this.#third, this.#fifth, this.#octave);
        this.#updateChordElement(this.#lowerRootCollection, ...ChordHelper.lowerRoot(this.#root, this.#third, this.#fifth, this.#octave));
        this.#updateChordElement(this.#raiseRootCollection, ...ChordHelper.raiseRoot(this.#root, this.#third, this.#fifth, this.#octave));
        this.#updateChordElement(this.#lowerThirdCollection, ...ChordHelper.lowerThird(this.#root, this.#third, this.#fifth, this.#octave));
        this.#updateChordElement(this.#raiseThirdCollection, ...ChordHelper.raiseThird(this.#root, this.#third, this.#fifth, this.#octave));
        this.#updateChordElement(this.#lowerFifthCollection, ...ChordHelper.lowerFifth(this.#root, this.#third, this.#fifth, this.#octave));
        this.#updateChordElement(this.#raiseFifthCollection, ...ChordHelper.raiseFifth(this.#root, this.#third, this.#fifth, this.#octave));

        this.#updateChordElement(this.#chordPreview, this.#root, this.#third, this.#fifth, this.#octave);
    }

    #updateOctave() {
        this.#octaveControl.setAttribute("octave", this.#octave.toString());
    }

    #dispatchOctaveChange() {
        this.dispatchEvent(new CustomEvent<Chord>(
            "chordPicked",
            {
                bubbles: true,
                detail: [
                    this.#root!,
                    this.#third!,
                    this.#fifth!,
                    this.#octave
                ]
            }
        ));
    }
}

export function initChordGraphElement() {
    initChordCollectionElement();
    initOctaveControlElement();
    initChordPreviewElement();
    defineElement("chord-graph", ChordGraphElement);
}

declare global {
    interface HTMLElementTagNameMap {
        "chord-graph": ChordGraphElement;
    }
}
