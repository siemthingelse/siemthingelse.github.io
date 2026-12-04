---
title: "Cota Coach"
description: "Entrenador de IA casero con Garmin, Strava y Claude para recuperarme de una rotura de menisco: análisis FIT, TSS/CTL y planes en el reloj."
pubDatetime: 2026-12-04T20:55:54Z
tags: ["garmin", "ai", "recovering", "aicoach"]
draft: false
lang: es
---
Conoce a Cota Coach: mi propio sistema de entrenamiento personal creado para guiarme en la vuelta a la forma física tras una lesión de rodilla. 

![Descripció de la imatge](../../../assets/posts/cota-coach/cota-coach-4b63a1.png)

Ahora mismo, las pautas médicas son estrictas: cero deportes de impacto, absolutamente ninguno. Por ahora, se trata estrictamente de sesiones de gimnasio de bajo impacto y rodillo en interiores, aumentando muy gradualmente mientras espero mi próxima cita médica.

Para gestionar esta rehabilitación y el entrenamiento futuro, he montado un stack automatizado y autohospedado para registrar, analizar y planificarlo todo.

## La arquitectura y el ecosistema

![Descripció de la imatge](../../../assets/posts/cota-coach/garmin-strava-coach-diagram-5e1574.jpg)

Todo el sistema conecta múltiples componentes locales, automatizaciones y herramientas de IA:

* **garmin-sync**: Se ejecuta en mi servidor "lumon" mediante Docker + PostgreSQL. Se sincroniza con Garmin varias veces al día, realiza una sincronización más ligera cada hora e importa mi historial de Strava.
* **Conector MCP de "Garmin"**: Proporciona a Claude acceso a herramientas para leer el estado, la PMC, las actividades y realizar análisis profundos. También tiene permisos de escritura para actualizar mi diario, objetivos, calendario y enviar entrenamientos estructurados directamente a mi reloj.
* **Aplicación web privada Cota Coach**: Un panel de artefactos dedicado que incluye las pestañas Today (Hoy), Fitness, Activities (Actividades), Analysis (Análisis), Plan, Calendar (Calendario), Journal (Diario) y Coach (chat interactivo), totalmente localizada tanto en catalán como en inglés.
* **Bot de Telegram "Cota"**: Gestiona la comunicación diaria. Envía un informe matutino, pide el RPE, las sensaciones subjetivas y el dolor después de cada actividad registrada, realiza una comprobación vespertina de la rodilla y ofrece un resumen semanal todos los lunes.
* **Infraestructura y hardware**:
  * Copias de seguridad cifradas fuera de las instalaciones en Backblaze B2.
  * Una báscula Xiaomi del baño conectada a una pantalla ESP32, que envía automáticamente las métricas de peso y composición corporal a Garmin a través de Home Assistant.
  * Un calendario sincronizado con un feed iCal.

## 1. Fuente de datos e ingesta

En lugar de depender de los resúmenes de la API de alto nivel, el pipeline de análisis procesa los archivos de actividad originales (`.fit`, `.gpx` o `.tcx`, incluidos los archivos comprimidos en gzip). 

Estos archivos se extraen directamente de Garmin o se importan desde exportaciones masivas de Strava (`strava_export*.zip` guardados en `data/`, que se excluye de las copias de seguridad). Las actividades de Strava sin métricas de potencia se ingieren y procesan sin problemas junto con el resto. 

Hasta ahora, el sistema ha procesado 1.499 actividades:
* **Running**: 502
* **Ciclismo de carretera**: 325
* **Trail running**: 300
* **Rodillo (indoor)**: 169
* **Caminatas**: 108
* **MTB**: 33
* **Cinta de correr**: 16

## 2. Carga de entrenamiento y el Gráfico de Gestión del Rendimiento (PMC)

Para obtener una PMC precisa sin los sesgos integrados de Garmin, la carga de entrenamiento se calcula en función de los datos disponibles:

* **Ciclismo con potenciómetro**: El TSS se calcula directamente a partir de la potencia normalizada (NP) y mi FTP personalizado. Evito por completo el cálculo de TSS nativo de Garmin porque el reloj tenía mi FTP configurado demasiado alto.
* **Actividades sin potenciómetro (running, importaciones de Strava, etc.)**: Utiliza el hrTSS calculado mediante el TRIMP de Banister, escalado para que 1 hora en la frecuencia cardiaca del umbral de lactato (LTHR) equivalga a 100 TSS.
* **Actividades sin datos de frecuencia cardiaca**: Utiliza un TSS fijo de respaldo por hora específico para cada deporte.
* **Métricas de carga**: Sigue las convenciones estándar de TrainingPeaks con la Carga de Entrenamiento Crónica (CTL) en una constante temporal de 42 días, la Carga de Entrenamiento Aguda (ATL) en 7 días y el Balance de Estrés del Entrenamiento (TSB).
* **Validación**: El TSS basado en potencia y en frecuencia cardiaca muestra una sólida correlación de 0,89–0,92 en todo el conjunto de datos.

## 3. Métricas de alta resolución por actividad

![Descripció de la imatge](../../../assets/posts/cota-coach/cota-coach-2-ed22b8.png)

Cada sesión se analiza segundo a segundo a 1 Hz mediante `analysis.py` para extraer métricas fisiológicas granulares:

* **Factor de Eficiencia (EF) y GAP**: Ritmo ajustado por pendiente de Minetti (GAP) por latido para running; potencia normalizada por latido para ciclismo cuando hay un potenciómetro presente. Un aspecto fundamental es que el EF de ciclismo derivado de la potencia se separa estrictamente del EF basado en la velocidad.
* **Desglose más profundo**: Desacoplamiento aeróbico, ritmo/potencia base a frecuencias cardiacas aeróbicas, VAM, zonas de frecuencia cardiaca ancladas al LTHR, mejores esfuerzos y detección automática de subidas con 40 m o más de desnivel positivo.

## 4. Fragmentos normalizados y segmentos comparables (Analysis v3)

Para realizar un seguimiento de la verdadera forma física aeróbica en terrenos muy diferentes, los entrenamientos se dividen en intervalos normalizados: bloques de 1 km para running y bloques de 5 minutos para ciclismo. 

Para tener en cuenta el retraso fisiológico, la frecuencia cardiaca se desplaza 40 segundos hacia adelante. El pipeline descarta el calentamiento, las paradas completas, las bajadas pronunciadas y los esfuerzos irregulares o interrumpidos. 

Los datos supervivientes generan un `ref_value` limpio: mi ritmo a unos constantes 150 ppm al correr, o los vatios brutos a 140 ppm sobre la bici. Esto sirve como la métrica principal de la verdadera condición cardiovascular, comparando cada segmento con fragmentos equivalentes del año pasado que compartan pendientes y esfuerzos similares.

## 5. Comparaciones automatizadas y coincidencia de rutas

* **Comparaciones de actividades**: El sistema señala las sesiones del mismo deporte con una distancia total dentro de un margen de ±15 % y un desnivel comparable, emitiendo un veredicto claro: *mejor*, *similar* o *peor*.
* **Coincidencia topológica**: Los trayectos, rutas y subidas individuales repetidos se detectan automáticamente mediante agrupamiento de coordenadas (clustering) y se les asignan nombres legibles por humans a través de OpenStreetMap.
* **Vistas de tendencias**: Las métricas de progreso se consolidan automáticamente en ventanas mensuales, trimestrales y anuales.

## 6. Análisis de factores de rendimiento (`factors.py`)

Para descubrir qué impulsa realmente los días buenos, el EF de cada sesión se compara con la mediana móvil de los ±60 días circundantes. 

Esta delta de rendimiento se correlaciona con:
* Duración y calidad del sueño
* VFC y frecuencia cardiaca en reposo
* TSB (estado de forma)
* Condiciones meteorológicas históricas a través de Open-Meteo/ERA5
* Hora del día
* Días de descanso anteriores
* Garmin Body Battery

Para filtrar el ruido, el sistema solo informa de los factores que alcanzan un umbral de significación estadística de z ≥ 2.5.

## 7. Análisis estratégico: Aprendiendo de 2023–2025

Aplicando este motor a los archivos históricos de Garmin y Strava he podido construir mi base:

* **Polarización agresiva**: El trabajo de base aeróbica en la Zona 1 saltó del 25 % al 55 % del volumen total de entrenamiento.
* **Distribución del volumen**: Alta frecuencia (6–7 sesiones a semana) estructurada en torno a una única sesión semanal de calidad/intensidad.
* **Estructura**: Tiradas largas ancladas en los fines de semana, complementadas con una semana de recuperación dedicada cada 4–5 semanas.

Los resultados históricos hablan por sí solos: este mismo esquema exacto redujo mi tiempo en 10 km de 51:40 a 39:42. A medida que navego por esta rehabilitación de rodilla y acumulo volumen en interiores de cara al 15/12, estos mismos principios basados en datos forman el plano de la remontada.
