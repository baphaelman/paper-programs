# The Sound of Pascal

Steven Martin’s [October article](https://vintageapple.org/macuser/pdf/MacUser_8610_October_1986.pdf#page=112) tells readers to add four listings to the Shell from the July and August 1986 issues of *MacUser*. The [next page](https://vintageapple.org/macuser/pdf/MacUser_8610_October_1986.pdf#page=113) describes the File menu. The result was a music demonstration with two choices and Quit. It had no composition editor.

## Try it

1. Open [the exhibit](https://baphaelman.github.io/paper-programs/#item/sound-of-pascal). Either dated button opens a large scan, including when that issue is already on display.
2. Save [the October page](https://archive.org/download/MacUser8610October1986/MacUser_8610_October_1986/page/n170.jpg) at full size and choose the image in the exhibit. You can also copy and paste the image itself, or choose the MacBinary file from the [two-print experiment](../../reader/README.md#two-print-experiment). A screenshot or resized picture will not work.
3. Use File or the two playback shortcuts. Play Music lasts 6.8 seconds. Crab Canon lasts 48 seconds. The notes reverse halfway through. Quit closes the demonstration inside the page.

## What the browser reads

Archive images can be displayed directly. The reader needs an image supplied by the visitor to sample its pixels. It receives the image only on file selection or paste. The reader never uploads the file, polls the clipboard or saves programs in browser storage.

The [geometry](geometry.json) measures the four rightmost strips of one 4,626 × 6,485 JPEG. The short strip to their left belongs to another program. We measured the endpoints at ten-row intervals. The [sampler](page.ts) uses a single set of 77 weights to compare neighboring pixels on opposite sides of each pair. It makes the two parity corrections per row where needed. Length, order, checksum and SHA-256 must pass for each packet. The assembled file must also match the [catalog fingerprint](../../catalog/editions/sound-of-pascal.json).

We calibrated the filter with all four packets from the previous October and December recovery. Reproducing those same 11,648 bytes confirms repeatability on this particular scan. It cannot establish independent agreement with a publisher’s disk. No scan, listing, historical recording, error patch or per-note table is included here.

## What runs

The [interpreter](listings.js) reads the 11,054-byte text fork. It supports the Pascal procedures, variables, loops, arrays, records, pointer aliases, calls and menu cases used in these four fragments. It does not evaluate guest text as JavaScript. The browser supplies a replacement for the surrounding Shell, the event loop, window drawing and sound hardware. The title, menu entries, choice dispatch, note tables, waveform and reversal loop come from the recovered text.

The [sound model](sound.js) uses 60 ticks per second and approximately 44.93 microseconds per phase step. Two counts beyond the audible range become silent intervals. The original sound calls were synchronous. The browser renders them into a temporary audio buffer so you can switch pieces, pause and seek. The note display and playback shortcuts are modern listening aids. Font metrics and analog output can differ from the original hardware.

The [separate modern performance](../../music/README.md) plays only in Modern examples. It is never substituted for a missing scan here.
