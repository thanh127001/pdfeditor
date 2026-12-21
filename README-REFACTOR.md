# PDF Editor

A static browser-based PDF editor. It runs directly from source; no bundler, build step, Node.js runtime on the hosting server, or generated distribution folder is required.

## Run locally

Serve the repository root over HTTP (ES modules do not run reliably from `file://`):

```bash
python -m http.server 8000
```

Open `http://localhost:8000/`. Bootstrap, Bootstrap Icons, PDF.js, and pdf-lib are loaded from their existing CDN URLs, so an Internet connection is required.

## Source layout

- `index.html`: application markup and external library references.
- `js/app.js`: application entry point and the small runtime adapters used by the existing editor.
- `js/core.js`: existing editor runtime and UI behavior.
- `js/pdf-operations.js`: PDF import, rendering, page-size, and export engine.

The entry point imports only two local JavaScript modules. The previous OOP scaffolding consisted mostly of thin classes that were not wired into the actual editor runtime; the runtime adapters required by the existing implementation are now kept in the entry point instead of loading those classes as separate browser modules.

## Browser requests

The application itself loads three local JavaScript files: `app.js`, `core.js`, and `pdf-operations.js`. CDN requests for Bootstrap, Bootstrap Icons, PDF.js, and pdf-lib remain separate. The small application-specific CSS rules remain inline in `index.html` to avoid an additional stylesheet request.
