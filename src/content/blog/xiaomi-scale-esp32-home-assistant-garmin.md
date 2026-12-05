---
title: "Ditching the Xiaomi App with a €15 ESP32 Screen and Home Assistant"
description: "Turn a Xiaomi Mi Scale into a smart scale: an ESP32 screen shows your weight and Home Assistant sends body composition to Garmin. No app."
pubDatetime: 2026-12-05T10:15:14Z
tags: ["xiaomi", "bodycomposition", "homeassistan", "esp32"]
draft: false
---
I have a Xiaomi Mi Body Composition Scale 2 in the bathroom. It is a reliable scale, but it is bound to the proprietary Xiaomi app. Opening a phone application after every weigh-in becomes tedious, and the telemetry remains locked inside the vendor ecosystem.

My requirements were threefold: to read my weight immediately on a local display, to automatically separate my partner's measurements from mine, and to export all metrics into Garmin Connect alongside my existing training data. The entire workflow now operates without requiring a smartphone.


![Descripció de la imatge](../../assets/posts/xiaomi-scale-esp32-home-assistant-garmin/img-4770-5e9d60.jpg)


## The architecture

The scale broadcasts telemetry frames over Bluetooth Low Energy (BLE). Any nearby listening post can capture these advertisements. The deployment strategy was straightforward: position a microcontroller adjacent to the scale to capture the BLE broadcasts, render the output locally, and forward the payload upstream.

## The hardware

- **The scale:** A stock Xiaomi Mi Body Composition Scale 2, operating without firmware modifications.
- **The processing unit:** An inexpensive ESP32 development board featuring an integrated color TFT touchscreen, mounted on the bathroom wall. These boards cost approximately €15 and require only a standard USB power supply.

No soldering or auxiliary sensors are necessary.


## Data flow and processing

When stepping onto the scale, it executes a measurement. If the user is barefoot, it also computes electrical impedance. Both parameters are broadcast via BLE advertisements.

The ESP32 captures the BLE frames and renders the weight on its display within seconds. Downstream automation rules handle the rest:

- **User identification:** Since my partner and my baseline weights differ significantly, a threshold parameter assigns the payload to the correct user profile. This threshold is managed via Home Assistant without requiring firmware updates.
- **Deduplication:** The pipeline accepts only the first valid weigh-in of the day, discarding subsequent checks to prevent history pollution.
- **Composition calculation:** While the vendor app typically derives metrics such as body fat, muscle mass, water weight, and bone mass, these formulas were reimplemented within Home Assistant using weight, impedance, height, age, and basal metabolic rate (BMR).
- **Impedance fallbacks:** If weighed while wearing socks, impedance measurement fails. In this scenario, only the raw weight is transmitted, avoiding erroneous estimations.

The resulting dataset is forwarded to Garmin Connect with an accurate timestamp matching the weigh-in event, aligning correctly with running metrics, sleep data, and HRV logs.

## The software stack

The ESP32 runs ESPHome. Rather than developing a bespoke firmware from scratch, the hardware components—display, BLE scanner, and scale sensor—are declared via a YAML configuration file. ESPHome natively includes a component for Xiaomi BLE scales.

Home Assistant ingests the payload, computes body composition metrics, and dispatches the data via the Garmin Connect API integration. Additionally, Home Assistant calculates 7-day moving averages and 4-week trends to mitigate variance introduced by hydration levels, sodium intake, or late meals.

## Operational considerations

- **BLE propagation:** ESP32 reception range is critical. A diagnostic metric tracking the number of received advertisement packets per minute was implemented to monitor link stability.
- **Timestamp synchronization:** Payloads must include the local timestamp to prevent timezone discrepancies in Garmin logging.
- **Trend analysis:** Daily weight fluctuations necessitate evaluating moving averages rather than isolated data points.
- **Power management:** The touchscreen utilizes a sleep state to prevent unwanted illumination during nocturnal bathroom visits.

## Conclusion

The implementation successfully removes the mobile application dependency. Weighing in results in immediate visual feedback on the wall display, followed by automated ingestion into Garmin Connect. This integration bridges a standard consumer scale with a localized smart home ecosystem.
