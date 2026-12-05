// Shared challenge data shape, identical across every era branch.
// See CLAUDE.md -> "Decade IDE Specification" for the contract.

export interface Challenge {
    id: string;             // unique slug, e.g. "00s-nullpointer-1"
    description: string;    // one sentence: what is broken and what to do
    brokenCode: string;     // the full code shown in the editor, including the bug
    solution: string;       // the full corrected code (used for comparison)
    timeLimit: number;      // seconds
    language: string;       // for display / syntax hint, e.g. "java", "pascal", "fortran"
    editableLines: number[]; // 1-based line numbers the player is expected to change (hint only)
    hint: string;            // optional nudge the player can reveal if they're stuck
}
