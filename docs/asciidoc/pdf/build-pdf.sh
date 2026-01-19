#!/bin/bash
# Build PDF for Obsidian AsciiDoc Viewer documentation

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ASCIIDOCTOR_PDF="$HOME/.local/share/gem/ruby/3.4.0/bin/asciidoctor-pdf"

# Check if asciidoctor-pdf exists
if [ ! -f "$ASCIIDOCTOR_PDF" ]; then
    echo "Error: asciidoctor-pdf not found at $ASCIIDOCTOR_PDF"
    echo "Install with: gem install asciidoctor-pdf"
    exit 1
fi

echo "Building Obsidian AsciiDoc Viewer PDF..."

$ASCIIDOCTOR_PDF \
    -a pdf-theme="$SCRIPT_DIR/obsidian-asciidoc-theme.yml" \
    -a pdf-fontsdir="$SCRIPT_DIR/fonts;GEM_FONTS_DIR" \
    -a icons=font \
    -a source-highlighter=rouge \
    -a rouge-style=monokai \
    -o "$SCRIPT_DIR/output/obsidian-asciidoc-reference.pdf" \
    "$SCRIPT_DIR/obsidian-asciidoc-reference.adoc"

if [ $? -eq 0 ]; then
    echo "PDF built successfully: $SCRIPT_DIR/output/obsidian-asciidoc-reference.pdf"
else
    echo "PDF build failed"
    exit 1
fi
