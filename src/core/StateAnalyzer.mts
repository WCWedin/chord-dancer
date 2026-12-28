import type { Chord, State } from "./types.mjs";

export class StateAnalyzer {
    static identifySkips(state: State)  {
        return state.map((currentChord, chordIndex, chords) => {
            if (chordIndex === 0) return [];
            const previousChord = chords[chordIndex - 1]!;
            const currentNotes = StateAnalyzer.#getNotes(currentChord);
            const previousNotes = StateAnalyzer.#getNotes(previousChord);
            return currentNotes
                .map(note => ![(note + 11) % 12, note, (note + 1) % 12].some(checkNote => previousNotes.includes(checkNote)))
                .reduce((skippingIndices, isSkipping, noteIndex) => isSkipping ? skippingIndices.concat(noteIndex.toString()) : skippingIndices, [] as string[]);
        });
    }

    static #getNotes(chord: Chord) {
        return [chord[0], (chord[0] + chord[1]) % 12, (chord[0] + chord[2]) % 12].sort();
    }
}