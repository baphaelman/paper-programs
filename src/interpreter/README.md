# Text programs

This interpreter reads the original, tokenized Applesoft BASIC files produced by the project's local reader. It has a fixed 40-column, 24-row text display. It does not include an Apple ROM, DOS, historical software, or a third-party BASIC runtime.

## Integration

Import `runBasic` and `detokenize` from `index.js`. Before running a historical file, verify its length and SHA-256 against the selected catalog entry. Use the complete file as a `Uint8Array`, including its two-byte length. Line links are checked at the standard Applesoft start address of $0801. For a self-contained example, `pennantExample()` in `example.js` returns a new program in the same binary format.

* `runBasic(bytes, {onScreen, onError})` returns a session. The screen callback receives a plain text string and a mode. The modes are `line` for an editable response, `key` for one key, `running` while a program is working and `done` after it finishes. Render the screen and any messages as text, preserving whitespace.
* `session.send(keys)` accepts a string of keys. Use a carriage return for Return and a backspace character for Delete. Letters are converted to uppercase. Use `session.stop()` or `session.dispose()` when closing or switching programs.
* `onError(message)` receives a readable failure message. Restart by creating a new session.
* `detokenize(bytes)` returns a readable listing. Formatting and nonprinting characters are normalized. Keep the source bytes for preservation.

This is a bounded text interpreter. Graphics, machine-language calls, printer commands, disk access and memory access are unsupported. It uses a different random-number generator, approximates BASIC number formatting, ignores inverse and flashing attributes, and approximates the delays of empty loops. It cannot reproduce exact original timing. The byte stream is never evaluated as JavaScript. The interpreter limits input, memory, nesting and uninterrupted work.

Run `node --test src/interpreter/interpreter.test.mjs` from the repository root. The tests use newly written programs only.
