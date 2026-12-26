# Netclip

After downloading and extracting the repository, open the [new workspace](studio/index.html) in your browser. Expand the crop to include the entire drawing and check the count of boundary crossings. The [original interface](index.html) and [architecture diagram](studio/architecture.html) also open locally.

[中文说明](README.zh-CN.md) · A schematic cropper that keeps a numbered index of wires crossing its boundary. Use it to attach a focused design review image, point at a reference network or hand off an annotated sheet to a colleague.

![netclip in the browser](docs/preview.jpg)

## Quick start

Open `index.html` in a modern browser. Drag a rectangle over the sample amplifier. The sidebar tracks each crossing. Export a cropped PNG with a numbered legend, or download the structured JSON list.

For a real sheet:

1. Choose a PNG, JPEG or self-contained SVG. The browser uses its intrinsic pixel dimensions. Loading a new image replaces the current annotations, so save the sidecar first.
2. Optionally load a KiCad XML netlist. A minimal example is in `examples/netlist.xml`. Use one netlist revision per sheet. Identity inside this session is the file name and network code. Renaming or regenerating the file may change that identity.
3. Select the desired net explicitly or enter a manual name. In **沿线点选**, click consecutive vertices along the wire, then press **加入本页**. Repeat for additional wires. Use **拖动裁框** to place the crop.
4. Save annotations separately. To resume, open the original image and its matching JSON. A size check cannot detect two different designs with identical dimensions.

A netlist describes electrical membership, not pixel geometry. Manual tracing binds that geometry. Neither label recognition nor name matching is used to infer connectivity. Index entries may reference terminals on either side of the crop. Inspect the JSON for the complete list of mapped pins.

## Design

`src/clip.js` clips each polyline using a parametric interval. It discards edge tangencies, repeated vertices and runs coincident with the crop edge. An explicit vertex on an edge counts only when adjacent segments cross. Repeated hits at the same coordinate are deduplicated for the same nonempty net ID.

`src/draw.js` renders the editor and export with different transforms. `src/app.js` loads images, maps XML nodes, manages the tracing and cropping modes, and writes PNG plus two JSON formats. `examples/sheet.json` illustrates the sidecar contract. Its wire coordinates are in image space.

## Verification and scope

Run `node --test` with Node.js 20+. Cases include two-edge crossings, endpoint contact, reversed order, duplicate points and same-named local nets. The editor supports up to 1,000 traced lines and 64 crossings per crop. Check crowded number labels before sharing. The edge report includes net IDs and endpoint data. The full annotation file can reveal details outside the crop.

Future work includes a coordinate-aware KiCad export adapter, sheet revision fingerprints, collision-free label layout and a linkable set of review crops.

## Reliable annotation handoffs

A trace must contain at least two distinct points. A double click on a single pixel leaves the draft in the editor so you can add another vertex. Pointer locations use the image area inside the canvas border.

When reusing a nonempty net ID, keep the same name and set of pins on every segment. Pin order does not matter. Netclip rejects conflicting definitions before combining crossings, even if the wires coincide. Check the XML revision and reload a matching sheet if this occurs. A manually named wire with an empty ID has no confirmed terminals.

The optional crop box uses pixel values `x`, `y`, `w` and `h`. Other box properties are ignored. Invalid dimensions, a contradictory network or more than 64 crossings leave the previous sheet intact. To check a handoff, export the index, reload the image and its annotations, and compare the new index with the original.
