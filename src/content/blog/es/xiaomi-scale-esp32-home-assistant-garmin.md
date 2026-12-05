---
title: "Adiós a la app de Xiaomi con una pantalla ESP32 de 15 € y Home Assistant"
description: "Convierte tu Xiaomi Mi Scale en inteligente: una pantalla ESP32 muestra tu peso y Home Assistant envía la composición corporal a Garmin. Sin apps."
pubDatetime: 2026-12-05T10:15:14Z
tags: ["xiaomi", "bodycomposition", "homeassistan", "esp32"]
draft: false
lang: es
---
Tengo una Xiaomi Mi Body Composition Scale 2 en el baño. Es una báscula fiable, pero está atada a la aplicación privativa de Xiaomi. Abrir una aplicación en el móvil después de cada pesaje se vuelve tedioso, y la telemetría se queda encerrada en el ecosistema del fabricante.

Mis requisitos eran tres: leer mi peso inmediatamente en una pantalla local, separar automáticamente las mediciones de mi pareja de las mías y exportar todas las métricas a Garmin Connect junto con mis datos de entrenamiento existentes. Todo el flujo de trabajo opera ahora sin necesidad de un smartphone.


![Descripció de la imatge](../../../assets/posts/xiaomi-scale-esp32-home-assistant-garmin/img-4770-5e9d60.jpg)


## La arquitectura

La báscula emite tramas de telemetría mediante Bluetooth Low Energy (BLE). Cualquier punto de escucha cercano puede capturar estos anuncios. La estrategia de despliegue fue directa: colocar un microcontrolador junto a la báscula para capturar las emisiones BLE, renderizar el resultado localmente y reenviar la carga útil (*payload*) hacia arriba.

## El hardware

- **La báscula:** Una Xiaomi Mi Body Composition Scale 2 de serie, funcionando sin modificaciones de firmware.
- **La unidad de procesamiento:** Una económica placa de desarrollo ESP32 con una pantalla táctil TFT a color integrada, montada en la pared del baño. Estas placas cuestan aproximadamente 15 € y solo requieren una fuente de alimentación USB estándar.

No hace falta soldar ni añadir sensores auxiliares.


## Flujo de datos y procesamiento

Al subirse a la báscula, esta realiza una medición. Si el usuario está descalzo, también calcula la impedancia eléctrica. Ambos parámetros se transmiten mediante anuncios BLE.

El ESP32 captura las tramas BLE y muestra el peso en su pantalla en cuestión de segundos. Las reglas de automatización posteriores se encargan del resto:

- **Identificación de usuario:** Como el peso base de mi pareja y el mío difieren significativamente, un parámetro de umbral asigna los datos al perfil de usuario correcto. Este umbral se gestiona a través de Home Assistant sin necesidad de actualizar el firmware.
- **Deduplicación:** El flujo acepta únicamente el primer pesaje válido del día, descartando las comprobaciones posteriores para evitar ensuciar el historial.
- **Cálculo de la composición:** Aunque la aplicación del fabricante suele calcular métricas como la grasa corporal, la masa muscular, el agua corporal y la masa ósea, estas fórmulas se reimplementaron en Home Assistant utilizando el peso, la impedancia, la altura, la edad y la tasa metabólica basal (TMB).
- **Alternativas ante la falta de impedancia:** Si te pesas con calcetines, la medición de impedancia falla. En este escenario, solo se transmite el peso bruto, evitando estimaciones erróneas.

El conjunto de datos resultante se envía a Garmin Connect con una marca de tiempo precisa que coincide con el momento del pesaje, alineándose correctamente con las métricas de carrera, los datos de sueño y los registros de VFC.

## El *stack* de software

El ESP32 ejecuta ESPHome. En lugar de desarrollar un firmware a medida desde cero, los componentes de hardware —pantalla, escáner BLE y sensor de la báscula— se declaran mediante un archivo de configuración YAML. ESPHome incluye de forma nativa un componente para básculas BLE de Xiaomi.

Home Assistant ingesta los datos, calcula las métricas de composición corporal y envía la información a través de la integración de la API de Garmin Connect. Además, Home Assistant calcula medias móviles de 7 días y tendencias de 4 semanas para mitigar la variación introducida por los niveles de hidratación, la ingesta de sodio o las cenas tardías.

## Consideraciones operativas

- **Propagación BLE:** El alcance de recepción del ESP32 es crítico. Se implementó una métrica de diagnóstico para supervisar la estabilidad del enlace, haciendo un seguimiento del número de paquetes de anuncios recibidos por minuto.
- **Sincronización de marcas de tiempo:** Los datos deben incluir la hora local para evitar discrepancias de zona horaria en el registro de Garmin.
- **Análisis de tendencias:** Las fluctuaciones diarias de peso hacen necesario evaluar medias móviles en lugar de puntos de datos aislados.
- **Gestión de energía:** La pantalla táctil utiliza un estado de suspensión para evitar iluminaciones molestas durante las visitas nocturnas al baño.

## Conclusión

La implementación elimina con éxito la dependencia de la aplicación móvil. Pesarse ofrece un feedback visual inmediato en la pantalla de la pared, seguido de la ingesta automatizada en Garmin Connect. Esta integración conecta una báscula comercial estándar con un ecosistema de hogar inteligente local.
