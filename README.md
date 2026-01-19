# Obsidian AsciiDoc Viewer

Secure AsciiDoc viewer for Obsidian with native `.adoc` file support, edit mode, and diagram rendering.

## Features

| Feature | Description |
|---------|-------------|
| **Native .adoc Support** | View and edit `.adoc`, `.asciidoc`, and `.asc` files directly in Obsidian |
| **Edit/Read Mode** | Toggle between source editing and rendered preview (`Ctrl+E`) |
| **4-Layer Security** | Defense-in-depth protection for safe rendering of untrusted documents |
| **Mermaid Diagrams** | Client-side diagram rendering (no external network calls) |
| **PlantUML Support** | Optional self-hosted Kroki integration |
| **Obsidian Integration** | Respects your vault's theme and settings |

## Security Model

This plugin implements comprehensive security for safe rendering of untrusted documents:

```
Layer 1: Asciidoctor.js SECURE mode
    ↓ Disables includes, blocks file system access
Layer 2: Attribute filtering
    ↓ Blocks dangerous attributes
Layer 3: DOMPurify sanitization
    ↓ Strips XSS vectors, validates URLs
Layer 4: CSP-compatible output
    → No inline scripts, no eval()
```

### Security Levels

| Level | Description |
|-------|-------------|
| **SECURE** (default) | Maximum security - disables all potentially dangerous features |
| **SAFE** | Reduced security for trusted content |

## Installation

### Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest release
2. Create the plugin folder:
   ```bash
   mkdir -p <your-vault>/.obsidian/plugins/obsidian-asciidoc-viewer/
   ```
3. Copy the files to the plugin folder
4. Enable the plugin in Obsidian Settings → Community plugins

### From Source

```bash
git clone https://github.com/EvanusModestus/obsidian-asciidoc-viewer.git
cd obsidian-asciidoc-viewer
npm install
npm run build
```

Copy `main.js`, `manifest.json`, and `styles.css` to your vault's plugin folder.

## Usage

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+E` / `Cmd+E` | Toggle between Edit and Read mode |
| `Ctrl+S` / `Cmd+S` | Save and switch to Read mode |
| `Tab` | Insert 2-space indent (in Edit mode) |

### Diagram Support

#### Mermaid (Default - Client-Side)

```asciidoc
[mermaid]
----
graph TD
    A[Start] --> B{Decision}
    B -->|Yes| C[Action]
    B -->|No| D[End]
----
```

#### PlantUML (Self-Hosted Kroki)

Requires a local Kroki server:

```bash
docker run -d -p 8000:8000 yuzutech/kroki
```

Then enable in settings with `http://localhost:8000`.

## Settings

| Setting | Default | Description |
|---------|---------|-------------|
| Safe Mode | SECURE | Security level for rendering |
| Allow External Images | Disabled | Block external image loading for privacy |
| Diagram Strategy | Mermaid Only | Client-side Mermaid (most secure) |
| Kroki Server URL | localhost:8000 | Self-hosted Kroki for PlantUML |
| Theme | Obsidian Native | Matches your Obsidian theme |

## AsciiDoc Features Supported

- Document structure (headings, sections)
- Text formatting (bold, italic, monospace, subscript, superscript)
- Lists (ordered, unordered, definition)
- Tables with alignment
- Code blocks with syntax highlighting
- Admonitions (NOTE, TIP, WARNING, CAUTION, IMPORTANT)
- Links and cross-references
- Images (local by default)
- Mermaid diagrams
- PlantUML diagrams (with Kroki)

### Not Supported (Security)

- `include::` directives
- Custom macros
- External URI reading
- Arbitrary passthrough

## Documentation

Full documentation available in AsciiDoc format:

- **HTML Documentation** - Build with `cd docs/asciidoc && npx antora antora-playbook.yml`
- **PDF Reference** - Build with `./docs/asciidoc/pdf/build-pdf.sh`

## Development

```bash
# Install dependencies
npm install

# Development build (watch mode)
npm run dev

# Production build
npm run build

# Type checking
npm run typecheck
```

## Architecture

```
src/
├── AsciidocPlugin.ts          # Plugin lifecycle, commands
├── views/
│   └── AsciidocView.ts        # Edit/Read view (TextFileView)
├── renderer/
│   ├── AsciidocRenderer.ts    # Rendering orchestrator
│   ├── SanitizationLayer.ts   # DOMPurify (critical security)
│   └── DiagramProcessor.ts    # Mermaid/PlantUML handling
├── converters/
│   ├── MermaidConverter.ts    # Client-side Mermaid
│   └── PlantUMLConverter.ts   # Self-hosted Kroki
├── security/
│   └── SecurityConfig.ts      # Safe mode configurations
└── settings/
    ├── SettingsInterface.ts   # Types and defaults
    └── SettingsTab.ts         # Settings UI
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `npm run build` and test in Obsidian
5. Submit a pull request

## License

MIT

## Acknowledgments

- [Asciidoctor.js](https://asciidoctor.org/docs/asciidoctor.js/) - AsciiDoc processor
- [DOMPurify](https://github.com/cure53/DOMPurify) - HTML sanitization
- [Mermaid.js](https://mermaid.js.org/) - Diagram rendering
- [Kroki](https://kroki.io/) - Diagram server for PlantUML
