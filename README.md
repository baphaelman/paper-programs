# Paper Programs

[Visit the archive](https://baphaelman.github.io/paper-programs/) · [Explore the collection](https://baphaelman.github.io/paper-programs/#collection) · [Contribute a find](https://baphaelman.github.io/paper-programs/#help)

In the 1980s you could buy a magazine, run a scanner down a line of ink and load software into a home computer. The Cauzin Softstrip stored digital files as pairs of black and white cells. This project preserves the link between a printed page, a particular edition of a program, and the evidence for what survived.

[![Star Catch game and its working printed strip](docs/share.png)](https://baphaelman.github.io/paper-programs/)

## Try it

- **[Scan & play](https://baphaelman.github.io/paper-programs/)** reads a 160-byte game from the actual cover image. We wrote Star Catch as a modern example of the format. The [game program](demo/star.py) runs on a simulated 6502. The surrounding website draws the graphics and supplies your controls.
- **[Hunt for Mugwumps](https://baphaelman.github.io/paper-programs/#item/mugwump)** using a 1985 page. Twelve titles can be read on demand from the [Apple Sampler Library](src/sampler/README.md). The archive is named before the request. Only the browser retrieves the selected image. You can supply a matching PDF locally instead.
- **[Convert text](https://baphaelman.github.io/paper-programs/#item/red2blue)** with the original 1986 Red to Blue program. It runs against simulated files in your browser.
- **[Hear the Crab Canon](https://baphaelman.github.io/paper-programs/#item/sound-of-pascal)** and see why a Macintosh program had to be printed twice. The public recording is a new performance from Bach’s score.
- **[Trace Switch](https://baphaelman.github.io/paper-programs/#item/switch)** back to a [1985 author posting](https://usenet.trashworldnews.com/?thread=239484) and a separate magazine printing.
- **[Play with text](https://baphaelman.github.io/paper-programs/#pennants)** in an original Applesoft BASIC example. Use the [reader](reader/README.md) to recover a matching historical text program from your own page.

## See the paper while you play

Open any title in the [collection](https://baphaelman.github.io/paper-programs/#collection). Each link names the external archive that will supply its page. The selected printing and its barcode remain on screen beside the activity. Try the Original, Cleaned and Barcode controls. Use the slider or arrow keys to follow the printed squares. The expand button opens a larger view without restarting the program.

A shared link waits for a click before contacting the archive. The [viewer notes](src/print/README.md) explain how the two archives supply images, the local fallback, and the distinction between a scan and a reconstructed strip.

## How to help

A public source link, a printed page number, a more accurate credit or a play test is valuable. Start with [the contributor guide](CONTRIBUTING.md). You can use the [guided forms](https://github.com/baphaelman/paper-programs/issues/new/choose) without changing code. Please omit private information and files you lack permission to share.

## Scope and limits

The launch catalog contains 93 provisional Apple II editions, three Macintosh entries and one IBM PC entry. The Apple II count groups related files and removes identical copies. It is not a census of the format. Six programs were tested in detail in a local Apple II emulator, and 17 simpler programs passed a short behavior check. Of the remaining cases, some require other files or hardware and some need better evidence. The public text interpreter supports a narrower set than the private emulator. The paper reader checks file structure, but a printed checksum alone can miss errors.

Cataloging, verification, browser support and permission to distribute are separate decisions. Each entry has its own [catalog record](catalog/editions). [Archival holdings](archive/README.md) explains which original files are included and the evidence behind them. We preserve historical programs as recovered. Where source survives separately, we credit its origin. We don’t supply invented source listings for compiled files.

## Run the project

Open [docs/index.html](docs/index.html) from a local checkout in a modern browser. No server, account, analytics or browser extension is needed. To build from source use Node.js 22 and npm.

```sh
npm ci
npm test
npm run build
```

The build reads files from this project, including the catalog and the bundled fonts. It creates the page and a [machine-readable catalog](docs/catalog.json) for GitHub Pages. Commit regenerated public files with catalog changes. The Pages publishing source is the docs directory on the main branch. A separate local build can take a private data bundle only when explicitly requested, with an output path outside this repository. Never commit private builds or unreviewed inputs.

- [Reader setup and checks](reader/README.md) use Python. The reader is independent of the web build. After installing its dependencies, running `python demo/star.py` from this folder rebuilds the example strip and layout.
- [6502 game and optical sampler](src/arcade) read the known geometry of our example. General scan recovery lives in the [offline reader](reader).
- [Applesoft text interpreter](src/interpreter/README.md) and [Red to Blue simulation](src/red2blue/README.md) explain supported features.
- [Music](music/README.md) includes a score transcription, note timing, production script and recording.

## Background

[Contemporary report](https://www.atarimagazines.com/compute/issue73/ibm_computing.php) · [Cauzin patent](https://patents.google.com/patent/US4692603A/en) · [Reimsbach and Aycock’s study](https://link.springer.com/article/10.1007/s10502-021-09358-z) · [Gaming Alexandria’s type-in archive](https://www.gamingalexandria.com/wp/type-in-programs/).

The project code is [MIT licensed](LICENSE). See [third-party credits and archival terms](NOTICE.md).
