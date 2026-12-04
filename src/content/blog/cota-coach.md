---
title: "Cota Coach"
description: "Recovering from a meniscus tear with Garmin, Strava and an AI coach"
pubDatetime: 2026-12-04T20:55:54Z
tags: ["garmin", "ai", "recovering", "aicoach"]
draft: false
---
Meet Cota Coach: my personal training system built to guide my return to fitness following a knee injury.

![Descripció de la imatge](../../assets/posts/cota-coach/cota-coach-4b63a1.png)

Right now, medical guidelines are strict: no impact sports. I'm doing low-impact gym sessions and indoor trainer rides, scaled up very gradually.

To manage this rehab and future training, I've set up an automated, self-hosted stack to track, analyse, and plan everything.
## The Architecture & Ecosystem

![Descripció de la imatge](../../assets/posts/cota-coach/garmin-strava-coach-diagram-5e1574.jpg)

The whole system ties together multiple local components, automations, and AI tools:

* **garmin-sync**: Runs on my "lumon" server via Docker + PostgreSQL. It syncs with Garmin multiple times a day, performs a lighter sync hourly, and imports my Strava history.
* **"Garmin" MCP connector**: Gives Claude access to tools for reading status, PMC, activities, and deep analyses. It also has write access to update my journal, goals, and calendar, and to push structured workouts directly to my watch.
* **Cota Coach private web app**: A dedicated artifact dashboard featuring Today, Fitness, Activities, Analysis, Plan, Calendar, Journal, and Coach (interactive chat) tabs, fully localised in both Catalan and English.
* **"Cota" Telegram bot**: Handles daily communication. It delivers a morning report, prompts for RPE, subjective feelings, and pain after every logged activity, runs an evening knee check, and sends a weekly wrap-up every Monday.
* **Infrastructure & Hardware**:
  * Off-site encrypted backups to Backblaze B2.
  * A bathroom Xiaomi scale wired up to an ESP32 display, automatically pushing weight and body composition metrics to Garmin via Home Assistant.
  * A synchronised calendar with an iCal feed.

## 1. Data Source & Ingestion

Rather than relying on high-level API summaries, the analysis pipeline processes the raw activity files (`.fit`, `.gpx`, or `.tcx`, including gzipped archives).

These files are pulled directly from Garmin or imported from bulk Strava exports (`strava_export*.zip` stored in `data/`, which is excluded from backups). Strava activities without power streams are ingested and processed seamlessly alongside the rest.

So far, the system has chewed through 1,499 activities:
* **Running**: 502
* **Road cycling**: 325
* **Trail running**: 300
* **Indoor trainer**: 169
* **Walking**: 108
* **MTB**: 33
* **Treadmill**: 16

## 2. Training Load & The Performance Management Chart (PMC)

To get an accurate PMC without Garmin's built-in biases, training load is calculated from the available data:

* **Cycling with power**: TSS is calculated directly from Normalized Power (NP) and my custom FTP. I bypass Garmin's native TSS calculation entirely because the watch had my FTP set too high.
* **Activities without power (running, Strava imports, etc.)**: hrTSS is calculated via Banister TRIMP, scaled so that 1 hour at Lactate Threshold Heart Rate (LTHR) equals 100 TSS.
* **Activities without HR data**: Falls back to a sport-specific fixed TSS per hour.
* **Load metrics**: Standard TrainingPeaks conventions—Chronic Training Load (CTL) over a 42-day time constant, Acute Training Load (ATL) over 7 days, and Training Stress Balance (TSB).
* **Validation**: Power-based and HR-based TSS show a solid correlation of 0.89–0.92 across the dataset.

## 3. High-Resolution Per-Activity Metrics

![Descripció de la imatge](../../assets/posts/cota-coach/cota-coach-2-ed22b8.png)

Every session is parsed second by second at 1 Hz via `analysis.py` to extract granular physiological metrics:

* **Efficiency Factor (EF) & GAP**: Minetti Grade Adjusted Pace (GAP) per heartbeat for running; Normalized Power per heartbeat for cycling when a power meter is present. Crucially, power-derived cycling EF is strictly segregated from speed-based EF.
* **Deeper breakdown**: Aerobic decoupling, baseline pace/power at aerobic heart rates, VAM, LTHR-anchored HR zones, best efforts, and automatic detection of climbs with 40 m or more of elevation gain.

## 4. Normalised Chunks and Comparable Segments (Analysis v3)

To track true aerobic fitness across wildly different terrain, workouts are sliced into normalised intervals: 1 km chunks for running and 5-minute chunks for cycling.

To account for physiological lag, heart rate is shifted forward by 40 seconds. The pipeline discards the warm-up, full stops, steep descents, and irregular or interrupted efforts.

The surviving data yields a clean `ref_value`: my pace at a steady 150 bpm when running, or raw wattage at 140 bpm on the bike. This serves as the primary metric for true cardiovascular fitness, matching each segment against equivalent chunks from the past year with similar gradients and efforts.

## 5. Automated Comparisons and Route Matching

* **Activity comparisons**: The system flags sessions of the same sport with total distance within ±15% and comparable elevation gain, issuing a clear verdict: *better*, *similar*, or *worse*.
* **Topological matching**: Repeated courses, routes, and individual climbs are automatically detected using coordinate clustering and assigned human-readable names via OpenStreetMap.
* **Trend views**: Progress metrics are rolled up automatically across monthly, quarterly, and annual windows.

## 6. Performance Factor Analysis (`factors.py`)

To uncover what genuinely drives good days, each session's EF is benchmarked against the rolling median of the surrounding ±60 days.

This performance delta is correlated against:
* Sleep duration and quality
* HRV and resting HR
* TSB (form)
* Historical weather conditions via Open-Meteo/ERA5
* Time of day
* Preceding rest days
* Garmin Body Battery

To filter out noise, the system only reports factors meeting a statistical significance threshold of z ≥ 2.5.

## 7. Strategic Analysis: Learning from 2023–2025

By applying this engine across historical Garmin and Strava archives, I evaluated the methodology used to build my baseline.

* **Aggressive polarisation**: Aerobic base work in Zone 1 jumped from 25% to 55% of total training volume.
* **Volume distribution**: High frequency (6–7 sessions a week) built around a single weekly quality/intensity session.
* **Structure**: Long runs anchored on weekends, complemented by a dedicated recovery week every 4–5 weeks.

The historical results speak for themselves: this exact framework took my 10 km time down from 51:40 to 39:42. As I navigate this knee rehab and build up indoor volume toward 15/12, these same data-driven principles form the blueprint for the comeback.
