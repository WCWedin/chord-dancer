import { Renderer, StaveNote, TextNote, RenderContext, Stave, Voice, Formatter } from "vexflow";
import { StaveHelper } from "../core/StaveHelper.mjs";
import { defineElement } from "../core/dom.mjs";
import { ChordHelper } from "../core/ChordHelper.mjs";
import { chordHistory } from "../core/state.mjs";

export class ChordPreviewElement extends HTMLElement {
    #container;
    #width = 0;
    #root?: number;
    #third?: number;
    #fifth?: number;
    #octave: number = 0;

    static observedAttributes = ["root", "third", "fifth", "octave"];

    constructor() {
        super();

        const preview = this.attachShadow({ mode: "closed" });
        const style = new CSSStyleSheet();
        style.insertRule(`
        div {
            display: flex;
            justify-content: center;
            width: 100% !important;
        }`);
        style.insertRule(`
        .vf-stavenote:has(.skipping) {
            & .skipping {
                fill: var(--skipping-color);
            }

            & + text {
                fill: var(--skipping-text-color);;
            }
        }`);
        style.insertRule(`
        svg {
            stroke: var(--button-text-color);
            fill: var(--button-text-color);
        }`);
        preview.adoptedStyleSheets = [style];

        this.#container = document.createElement("div");
        preview.appendChild(this.#container);

        const resizeObserver = new ResizeObserver((entries) => {
            this.#width = entries[0]!.contentBoxSize[0]!.inlineSize;
            this.#render();
        });

        resizeObserver.observe(this);
        chordHistory.addEventListener("stateUpdated", () => this.#render());
    }

    attributeChangedCallback(name: string, oldValue: string, newValue: string) {
        if (oldValue === newValue) return;

        if (name === "root") {
            this.#root = parseInt(newValue);
            this.#render();
        }
        if (name === "third") {
            this.#third = parseInt(newValue);
            this.#render();
        }
        if (name === "fifth") {
            this.#fifth = parseInt(newValue);
            this.#render();
        }
        if (name === "octave") {
            this.#octave = parseInt(newValue);
            this.#render();
        }
    }

    get #staveWidth() {
        return this.#width - StaveHelper.metrics.horizontalMargin * 2;
    }

    get #previousChord() {
        if (chordHistory.selectedIndex !== null) {
            return chordHistory.selectedIndex > 0 ? chordHistory.getChord(chordHistory.selectedIndex - 1) : undefined;
        }
        return (chordHistory.latestChord);
    }

    #render() {
        if (this.#root === undefined
            || this.#third === undefined
            || this.#fifth === undefined) return;

        const topMargin = 9;
        const staveHeight = 110
        const octaveShift = this.#octave >= 3 ? -2 : this.#octave === 2 ? -1 : (this.#octave === -1 || this.#octave === -3) ? 1 : 0;
        const chordClef = this.#octave <= -2 ? "bass" : "treble";
        const skippingNotes = this.#previousChord !== null ? ChordHelper.identifySkips([this.#root, this.#third, this.#fifth, this.#octave], this.#previousChord) : [];
        const chord = StaveHelper.createChord(this.#root, this.#third, this.#fifth, this.#octave, octaveShift, chordClef, skippingNotes);
        const chordName = StaveHelper.nameChord(this.#root, this.#third, this.#fifth);

        this.#container.textContent = "";
        const renderer = new Renderer(this.#container, Renderer.Backends.SVG);
        const canvasWidth = this.#width;
        const canvasHeight = topMargin + staveHeight;
        renderer.resize(canvasWidth, canvasHeight);
        const context = renderer.getContext();

        this.#renderStave(chord, chordName, octaveShift, chordClef, context, topMargin);
    }

    #renderStave(chord: StaveNote, chordName: TextNote, octaveShift: number, chordClef: string, context: RenderContext, top: number) {
        const leftEdge = StaveHelper.metrics.horizontalMargin;
        const stave = new Stave(leftEdge, top, this.#staveWidth);
        stave.setContext(context);
        const clef = chordClef;
        const annotation = octaveShift === -2 ? '15ma' : octaveShift === -1 ? '8va' : octaveShift === 1  ? '8vb' : octaveShift === 2 ? '15mb' : undefined;
        stave.addClef(clef, "default", annotation);

        const voice = new Voice({ numBeats: 1, beatValue: 1 }).setContext(context);
        voice.addTickable(chord).setStave(stave);

        const chordNameVoice = new Voice({ numBeats: 1, beatValue: 1 }).setContext(context);
        chordName.setStave(stave);
        chordNameVoice.addTickable(chordName).setStave(stave);

        new Formatter().joinVoices([voice, chordNameVoice]).formatToStave([voice, chordNameVoice], stave);
        stave.draw();
        voice.draw();
        chordNameVoice.draw();
    }
}

export function initChordPreviewElement() {
    defineElement("chord-preview", ChordPreviewElement);
}

declare global {
    interface HTMLElementTagNameMap {
        "chord-preview": ChordPreviewElement;
    }
}
