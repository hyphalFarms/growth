# How much change comes from the camera?

1. Place a paper leaf beside a scale reference. Take a baseline photo and repeat it immediately without moving anything.
2. Repeat after shifting the camera. Change the light for a separate pair. Keep the silhouette in place.
3. For each pair, compare ordinary framing with a translucent outline of the original photo used as an alignment guide. Hold the crop and foreground selection rule fixed in the reference frame.
4. Record the share of the frame covered by the silhouette. Subtract the baseline percentage from each repeat percentage. Any difference in these unchanged pairs is measurement error.
5. Compare the largest absolute error with and without the guide. Flag a pair for review if the scale or outline cannot be aligned.

Use [comparisons.csv](comparisons.csv) to separate framing and lighting effects. An existing segmentation tool such as mycoVision can supply a comparison measurement. Growth can also be tested with a hand outline. Visible area depends on pose and overlap, so it is only one indicator of change.
