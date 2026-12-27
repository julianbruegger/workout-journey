# Training stats and body measurements

## Built

**Overview** shows volume, workouts, working sets and volume per workout. Switch between the last 4 weeks, 12 weeks and all time. Tap, hover or focus a bar for dates and totals. Vermilion marks leg volume. Green marks other volume. Consistency shows distinct training days, median full days between training dates and the largest single workout by volume. The latest break uses all available history.

![Overview with sample workouts](screenshots/training-stats.png)

**Muscles** shows front and back views and the count of working sets by primary muscle group. Select a group for its share of all recorded sets, active days, sets per active day, last training date and trend. Bar length shows the count relative to the busiest group. The body map uses four colour bands relative to that same maximum. Grey means no recorded sets or a region outside the map. “Other” is listed without colouring a body region. [Normalization](normalization.md) groups individual muscles together. An arm set cannot establish how much work went to each part of the arm.

### Breaks

Choose a minimum of 7, 14 or 28 consecutive full calendar days with no logged workout. The comparison uses the entire visible history, including older breaks outside the overview period. The most recent break opens first. An ongoing break excludes today and has no return figures. No gap is inferred before the first workout.

- **Before** uses the last three training days before a gap. **Earlier** uses the three training days preceding those. **On return** uses the first three training days back. Each window stops at another break. A partial window shows an average over the days present. A missing window shows a dash.
- Switch between weighted volume and recorded working sets. Each bar is one training day, including all sessions that day. The percentages compare averages with the preceding stage. Zero baselines have no percentage increase. The first day back also has a direct comparison with the last day before the break. The muscle table includes zeroes on days when a group has no recorded sets.
- For the overall pattern, compare each run of six training days within one uninterrupted stretch. If the last three average more than the preceding three, count an increase. Otherwise count flat or lower. Each rate divides the number followed by a qualifying gap by the number with an observed outcome in that category. Exclude the last day when there is neither a next workout nor an ongoing qualifying gap. Overlapping windows are descriptive. They do not identify causes or predict future breaks.

In the [sample break](screenshots/training-breaks.png), days 26–37 are empty. The averages are 47,466.67 kg earlier, 44,200 kg before and 44,866.67 kg on return. The first day back is 2,000 kg above the last workout before the break. Raising the threshold to 14 days removes this break.

### Measurements

Open **Stats → Measurements** outside replay. Enter any subset of body weight in kg, body fat in percent and tape measurements in cm. Expand **Left and right measurements** for paired sites. The [example log](screenshots/measurement-log.png) uses synthetic data. The app cannot infer muscle growth from changes in circumference.

- Use a local date through today. An additional entry on a saved date updates only filled fields. **Edit** can also clear fields. Keep at least one value per date, or delete the whole date with confirmation.
- Choose a latest reading to chart that metric. The chart uses actual date spacing and skips missing values. Tap or hover, or focus the chart and use the arrow keys. Change runs from the first to the latest reading of that metric. Body fat changes are in percentage points. In a linked view, **Compare with Hevy training** sums training days, volume and working sets over the same dates, including both endpoints.
- **Import CSV** provides a template. Retain Date and the columns you need. Use comma or semicolon separators, decimal points, up to two decimal places and one row per date. Use positive values up to 100 for body fat and 1,000 for weight and circumferences. These are input bounds. Files up to 1 MB are checked locally before confirmation. Unknown columns, unsupported units, duplicate dates or bad values reject the whole import. Review the new and existing date counts and preview before confirming.
- **Export CSV** downloads all saved dates. **Delete all measurements** requires confirmation. Account deletion, sign-out and demo reset leave the log intact. Anyone using this site in the same browser profile can access it. Clear it explicitly on a shared device. Manage downloaded files separately.

Synthetic CSV example

```csv
Date,Weight (kg),Body fat (%),Upper arm (cm),Waist (cm)
2025-06-17,73,19,32,82
2025-06-22,75,18.5,,81
```

This gives +2 kg, −0.5 percentage points and −1 cm at the waist. The upper arm has one reading.

## Decisions

- Use local calendar dates for linked workouts and simulated dates for demos. Group backwards from the selected end date in at most 12 intervals. Histories up to 12 days use daily bars. Up to 84 days use weeks. Longer histories use equal-sized groups of days. The oldest interval can be partial. Previous totals appear only when history reaches the start of the preceding equal period.
- Reuse normalized working sets and external volume in memory. Workouts with no set details contribute zero recorded sets. This can understate muscle training. Missing logs can also look like breaks. The [journey inactivity rule](gameplay.md#obstacles-and-replay) still uses elapsed time independently of the Stats threshold.
- The measurement log uses local storage under `narvik.measurements.v1`, separate from the demo and any account. Manual input and CSV avoid collecting additional account data. There is no automatic measurement import, sync, account isolation or server backup. The log checks for changes in other tabs and reports failed saves. Linked workout comparisons run in memory.

## Verification

Node tests passed for daily aggregation, prior periods, threshold boundaries, incomplete histories, ongoing breaks, partial returns, CSV validation and round trips. The example CSV above produced the stated changes. The production build passed. The Stats and measurement checks passed in Chromium, Firefox and WebKit, including accessibility scans, a synthetic Hevy comparison, replay isolation, export, editing, deletion and a failed storage write. Reviewed desktop and narrow Chromium layouts down to 320 px. Actual phones, assistive technology, live imports and third-party CSV variants remain unverified.
