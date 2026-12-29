# Growth

Track a visible boundary across repeat photos. Mark the first photo, plan a return visit, then compare the next outline with your own expectations and the previous interval.

**Hyphal Farms · 0.2.0 · Local browser prototype**

## Try it

Open `index.html` in a recent desktop browser with this folder intact. No account, package install, model, remote API or other Hyphal project is required. For a single file, use the portable build below.

The synthetic pair starts at **+23.5%**. Both preset polygons follow the blade. The earlier one is 90% of the later one along both axes, so the relative area change is 100 × (1 / 0.9² − 1). Click **Suggest** and tap the later blade. Look at the stem before approving. Any change in the answer here comes from the tracing rule. The underlying images have stayed fixed.

### Using a phone

Use a browser with JavaScript enabled. A file preview on a phone may only show a static page. For an iPhone on the same trusted Wi-Fi as a computer, serve just this extracted folder from the computer with `python -m http.server 8000`. Open `http://<computer-LAN-IP>:8000` in Safari. Keep private captures and exports outside the served directory. Stop the server with Ctrl+C. The server only delivers the static interface. Images are processed in the tab.

## Start with one photo

Choose **Use my photos** and supply just the earlier photo. Add the date, place three fixed landmarks and mark the boundary. **Set check-in** lets you choose a custom local date and time, or 9 AM tomorrow, in three days or in a week. The shortcuts count from today. **Save baseline** keeps the resized photo, geometry and timer in one private file. When you return, use **Open** followed by **Add follow-up photo**.

The countdown updates in the open tab. For an alert with the browser closed, choose **Download calendar reminder** and import the .ics file in your calendar. It requests a 15-minute event with a display alert at the start. Check the alert in your calendar. The event contains the study name and time. Photos stay out of it. The saved study uses local wall time, while the exported event fixes the corresponding UTC instant. Changing or clearing the timer cannot change an event you already imported.

## Compare a pair

1. Choose **Use my photos**. Import earlier and later images. JPEG and PNG are the most portable. Each file must be under 30 MB. Decoding of HEIC and other formats depends on the browser. Add dates if known.
2. **Align** using three fixed landmarks in the same order on each photo. Place the first two far apart and the third away from their line. Prefer a flat reference in the plane of the subject. Use stable landmarks outside the changing outline. Drag to correct placement. A numbered point can be deleted and placed again.
3. **Suggest** proposes an outer edge when you tap inside an isolated subject. **Trace** lets you tap vertices and finish a polygon. **Box** and **Oval** drop editable shapes with a tap or drag. The oval starts as a 12-sided polygon. One boundary is stored per photo. Starting a new one replaces the previous boundary. Undo recovers recent edits.
4. **Edit** a vertex with the magnifier or arrow buttons. Tap an edge to insert a point. Drag inside to move the outline. Zoom up to 8× and pan from outside the outline. Approve each shape after checking the same features are included in both. An edit cancels that outline’s approval.
5. A dashed line shows the other approved outline after alignment. **Copy to edit** creates a draft on the current photo. Recheck it against the image to avoid assuming the edge stayed fixed.
6. Select **Dates & target** to set or correct the two dates. Optionally enter an expected percentage range for the full interval.
7. **Save pair** downloads a private `.growth.json` with two resized PNG images, dates, vertices, landmarks, target, previous pace data and check-in time. Confirm the download before closing. **Open** restores the pair. For the next visit, **Use my photos** can reuse the later photo and its marks as the new baseline. Save each pair separately. Closing the tab loses unsaved edits.

## Read the growth analyzer

- **Area change** compares two approved outlines after alignment. It describes what was visible in the photos.
- **Daily average** is the constant compounded rate between those endpoints. A change of +21% over two calendar days is equivalent to +10% per day. Intermediate days were not observed. Missing, same-day or reversed dates suppress the rate and target comparison. Same-day area comparisons remain useful for checking repeatability.
- **Expected range** comes from you. If you expect 15% to 25% more area over 14 days, the sample’s +23.5% falls within that band. The example is synthetic. Real imports have no default target. The comparison includes both bounds and uses unrounded values. A result outside the band is a reason to inspect the photos and assumptions. It does not diagnose health.
- **Previous pace** appears after you reuse the last photo of a dated, approved pair and complete a new comparison. It is a snapshot of the previous interval’s daily average. Differences use percentage points per day. Keep marking the same feature. The prior target and check-in do not roll forward. Set them for the new interval.

Files from 0.1 still open. New pairs add optional settings to `growth/1`. A single photo uses `growth/baseline/1`. Keep these files private. Opening an older pair in the new editor does not modify the original.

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

The tests cover geometry, segmentation, time intervals, compounding, comparison gates, daylight saving changes and calendar export. The optional build inlines the same source into a portable HTML file. For the browser smoke test serve this folder locally and open `/tests/smoke.html`. It imports generated rectangles, exercises alignment, approvals, undo, export and reload, and checks a complete return visit, target comparison and calendar export at a narrow viewport. Simulated input cannot establish physical finger accuracy.

The original [experiment plan](EXPERIMENT.md) and [comparison sheet](comparisons.csv) remain available for a later camera study. The paper study can help estimate how much apparent change the camera alone introduces.

## Roadmap

These are planned investigations. The current analyzer compares visible area with a personal target and one earlier interval.

| Priority | Question | Next step |
| --- | --- | --- |
| 1. Repeatability | How much apparent change can we trust? | Repeat the unchanged-target test across framing and lighting conditions. Derive a noise band on one set of pairs and check it on another before labeling small differences inconclusive. |
| 2. History | Is the pace changing across visits? | Keep multiple dated observations per subject, graph reviewed area over time, and compare against a personal baseline with the observation count visible. |
| 3. Check-ins | Does a return prompt lead to usable comparisons? | Test recurring schedules, a list of due subjects and optional device notifications. Keep calendar export available. |
| 4. Expected and healthy growth | Which reference ranges are defensible? | Compare matched subjects, growth stages, conditions and measurement methods. Record source, sample size and uncertainty. Validate against independent observations before offering any health interpretation. Suppress unsupported comparisons. |

The first field check is whether reusing an outline and setting a return time saves effort over a camera roll and a physical mark. Live capture guidance and automatic lighting checks can follow if repeat framing is the bottleneck.
