# Growth

Compare the same visible boundary across two photographs. Put down a shape, refine its points and see the earlier outline on a later view.

**Hyphal Farms · 0.1.0 · Local browser prototype**

## Try it

Open `index.html` in a recent desktop browser with this folder intact. No account, package install, model, remote API or other Hyphal project is required. For a single file, use the portable build below.

The synthetic pair starts at **+23.5%**. Both preset polygons follow the blade. The earlier one is 90% of the later one along both axes, so the relative area change is 100 × (1 / 0.9² − 1). Click **Suggest** and tap the later blade. Look at the stem before approving. Any change in the answer here comes from the tracing rule. The underlying images have stayed fixed.

### Using a phone

Use a browser with JavaScript enabled. A file preview on a phone may only show a static page. For an iPhone on the same trusted Wi-Fi as a computer, serve just this extracted folder from the computer with `python -m http.server 8000`. Open `http://<computer-LAN-IP>:8000` in Safari. Keep private captures and exports outside the served directory. Stop the server with Ctrl+C. The server only delivers the static interface. Images are processed in the tab.

## Compare a pair

1. Choose **Use my photos**. Import earlier and later images. JPEG and PNG are the most portable. Each file must be under 30 MB. Decoding of HEIC and other formats depends on the browser. Add dates if known.
2. **Align** using three fixed landmarks in the same order on each photo. Place the first two far apart and the third away from their line. Prefer a flat reference in the plane of the subject. Use stable landmarks outside the changing outline. Drag to correct placement. A numbered point can be deleted and placed again.
3. **Suggest** proposes an outer edge when you tap inside an isolated subject. **Trace** lets you tap vertices and finish a polygon. **Box** and **Oval** drop editable shapes with a tap or drag. The oval starts as a 12-sided polygon. One boundary is stored per photo. Starting a new one replaces the previous boundary. Undo recovers recent edits.
4. **Edit** a vertex with the magnifier or arrow buttons. Tap an edge to insert a point. Drag inside to move the outline. Zoom up to 8× and pan from outside the outline. Approve each shape after checking the same features are included in both. An edit cancels that outline’s approval.
5. A dashed line shows the other approved outline after alignment. **Copy to edit** creates a draft on the current photo. Recheck it against the image to avoid assuming the edge stayed fixed.
6. **Save pair** downloads a private `.growth.json` with two resized PNG images, dates, vertices and landmarks. Confirm the download before closing. **Open** restores the pair. For the next visit, **Use my photos** can reuse the later photo and its marks as the new baseline. Save each pair separately. Closing the tab loses unsaved edits.

## Interpreting results

Working photos are at most 1,800 px on the long side. One nudge is one working pixel, independent of display zoom. Suggest uses a grayscale Otsu split at up to 480 px, follows the tapped four-connected component and simplifies its exterior to at most 22 handles. It cannot identify a subject. It can include a shadow, skip fine features or fill holes. Treat each suggestion as a draft.

The first two landmarks define a rotation, translation and uniform scale from later to earlier coordinates. The third is held out. Its residual is divided by the first pair’s separation. An offset over **2%** blocks the comparison. Missing, nearly collinear or very short reference spans and invalid polygons also block it. This provisional check does not validate perspective, depth, lighting or annotation precision.

Polygon area uses the shoelace formula. For later-to-earlier scale s, the displayed change is **100 × (later area × s² / earlier area − 1)**. The result is relative projected outline area. It differs from the percentage-point change in frame coverage in the paper plan. Growth makes no claim about biological growth, total volume or measurement significance. Rotation of a jar, reflections, tilted leaves and inconsistent boundaries can defeat the comparison even if the marks agree.

A useful first check is to load the same image twice and outline it twice independently with **Other outline** off. That tests marking consistency. Two shots of the same unchanged subject add camera error. A difference as small as that variation is inconclusive.

## Reproduce the checks

With Node.js 20 or newer, from this folder run

```sh
node --test tests/*.test.cjs
node build.cjs Growth.html
```

The tests cover exact area, transformations, gating, polarity, separated regions, concavities and rejected images. The optional build inlines the same source into a portable HTML file. For the browser smoke test serve this folder locally and open `/tests/smoke.html`. It imports generated rectangles, exercises alignment, approvals, undo, export and reload, and reuses a baseline at a narrow viewport. Simulated input cannot establish physical finger accuracy.

The original [experiment plan](EXPERIMENT.md) and [comparison sheet](comparisons.csv) remain available for a later camera study. This prototype compares imported photo pairs. Automatic lighting checks, live camera guidance, semantic recognition and a validated noise threshold are outside this iteration.
