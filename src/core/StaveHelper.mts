import { StaveNote, Accidental, TextNote } from "vexflow";
import { ChordHelper } from "./ChordHelper.mjs";
import type { State } from "./types.mjs";

export class StaveHelper {
    static metrics = Object.freeze({
        chordWidth: 150,
        clefWidth: 50,
        staveHeight: 130,
        topMargin: 30,
        horizontalMargin: 20,
        maxChords: 6
    });

    static noteNames = Object.freeze(["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"]);

    static createChord(root: number, third: number, fifth: number, octave: number, octaveShift: number, clef: string, skippingNotes: string[]) {        const position = 4 + octave;
        const keys = [
            `${StaveHelper.noteNames[root]}/${position}`,
            `${StaveHelper.noteNames[(root + third) % 12]}/${position + Math.floor((root + third) / 12)}`,
            `${StaveHelper.noteNames[(root + fifth) % 12]}/${position + Math.floor((root + fifth) / 12)}`
        ];

        const chord = new StaveNote(
            {
                keys,
                duration: "w",
                clef,
                octaveShift: -1 * octaveShift
            }
        );

        for (const index in keys) {
            if (keys[index]!.includes("#")) {
                chord.addModifier(new Accidental("#"), parseInt(index));
            }
            
            if (skippingNotes.includes(index)) {
                chord.noteHeads[index]?.addClass("skipping");
            }
        }

        return chord;
    }

    static nameChord(root: number, third: number, fifth: number) {
        return new TextNote({
            text: ChordHelper.nameChord(root, third, fifth) ?? "",
            duration: "w",
            font: {
                family: "system-ui",
                size: 15,
                weight: ""
            },
            line: 0
        });
    }

    static identifySkips(state: State)  {
        return state.map((currentChord, chordIndex, chords) => {
            if (chordIndex === 0) return [];
            const previousChord = chords[chordIndex - 1]!;
            return ChordHelper.identifySkips(currentChord, previousChord);
        });
    }
}
