# Threadbook self-hosted fonts

Retrieved 2026-11-29 from the official Google Fonts CSS2 API using a modern Chrome user agent; WOFF2 assets retrieved from fonts.gstatic.com. All 18 asset retrievals returned HTTP 200. Each asset has a valid wOF2 signature and was decoded/inspected with fontTools.

CSS: `font-faces.css` (uses `assets/fonts/<filename>.woff2`, normal style, requested weights, font-display: swap and original Unicode ranges).

All fonts use SIL Open Font License 1.1. Keep the matching `*-OFL.txt` files with distribution. No FontSpace or personal-use font downloads are involved.

| Asset | Bytes |
| --- | ---: |
| chakra-petch-400-latin-ext.woff2 | 8,860 |
| chakra-petch-400-latin.woff2 | 9,756 |
| chakra-petch-600-latin-ext.woff2 | 9,056 |
| chakra-petch-600-latin.woff2 | 9,968 |
| exo-2-400-700-latin-ext.woff2 | 30,832 |
| exo-2-400-700-latin.woff2 | 40,896 |
| ibm-plex-sans-400-700-greek.woff2 | 19,500 |
| ibm-plex-sans-400-700-latin-ext.woff2 | 30,964 |
| ibm-plex-sans-400-700-latin.woff2 | 45,712 |
| jetbrains-mono-400-600-greek.woff2 | 6,836 |
| jetbrains-mono-400-600-latin-ext.woff2 | 11,624 |
| jetbrains-mono-400-600-latin.woff2 | 31,432 |
| oxanium-400-700-latin-ext.woff2 | 7,824 |
| oxanium-400-700-latin.woff2 | 14,044 |
| stix-two-text-400-greek.woff2 | 9,532 |
| stix-two-text-400-latin-ext.woff2 | 31,468 |
| stix-two-text-400-latin.woff2 | 16,776 |
| silkscreen-400-latin.woff2 | 8,404 |

WOFF2 total: 343,484 bytes (335.43 KiB).

## Official sources

- Exo 2: https://github.com/google/fonts/tree/main/ofl/exo2; license https://raw.githubusercontent.com/google/fonts/main/ofl/exo2/OFL.txt
- Chakra Petch: https://github.com/google/fonts/tree/main/ofl/chakrapetch; license https://raw.githubusercontent.com/google/fonts/main/ofl/chakrapetch/OFL.txt
- IBM Plex Sans: https://github.com/google/fonts/tree/main/ofl/ibmplexsans; license https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexsans/OFL.txt
- JetBrains Mono: https://github.com/google/fonts/tree/main/ofl/jetbrainsmono; license https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/OFL.txt
- Oxanium: https://github.com/google/fonts/tree/main/ofl/oxanium; license https://raw.githubusercontent.com/google/fonts/main/ofl/oxanium/OFL.txt
- Silkscreen: https://github.com/google/fonts/tree/main/ofl/silkscreen; license https://raw.githubusercontent.com/google/fonts/main/ofl/silkscreen/OFL.txt
- STIX Two Text: https://github.com/google/fonts/tree/main/ofl/stixtwotext; license https://raw.githubusercontent.com/google/fonts/main/ofl/stixtwotext/OFL.txt

Google CSS request: https://fonts.googleapis.com/css2?family=Exo+2:wght@400..700&family=Chakra+Petch:wght@400;600&family=IBM+Plex+Sans:wght@400..700&family=JetBrains+Mono:wght@400..600&family=Oxanium:wght@400..700&family=Silkscreen&family=STIX+Two+Text&display=swap

## Coverage notes

Latin and LatinExt are included for reading faces; Silkscreen is Latin only for the brand. Greek subsets are included for IBM Plex Sans, JetBrains Mono, and STIX Two Text. Exo 2, Chakra Petch and Oxanium do not offer Greek in this API response; use the IBM Plex Sans / JetBrains Mono / STIX fallback when Greek is needed.

STIX Two Text provides readable serif text and Greek but is not STIX Two Math. These Google Fonts subsets contain U+2212 minus and U+2215 division slash, not a full mathematical operator alphabet. Render full mathematical notation through the application math renderer and its supplied math fonts.

Metadata: `metadata.json` lists decoded family/style, variable weight axes, glyph counts and operator coverage. `manifest.json` lists the exact original Google CDN URLs, HTTP statuses and byte sizes. Original unmodified API CSS is retained as `google-fonts.css` for provenance.
