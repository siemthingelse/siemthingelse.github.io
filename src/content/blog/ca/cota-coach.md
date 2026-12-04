---
title: "Cota Coach"
description: "Entrenador d'IA casolà amb Garmin, Strava i Claude per recuperar-me d'un trencament de menisc: anàlisi FIT, TSS/CTL i plans al rellotge."
pubDatetime: 2026-12-04T20:55:54Z
tags: ["garmin", "ai", "recovering", "aicoach"]
draft: false
lang: ca
---
Us presento Cota Coach: el meu propi sistema d'entrenament personal, creat per guiar-me mentre recupero la forma física després d'una lesió al genoll.

![Descripció de la imatge](../../../assets/posts/cota-coach/cota-coach-4b63a1.png)

Ara mateix, les indicacions mèdiques són estrictes: zero esports d'impacte. De moment em toca limitar-me a sessions de gimnàs de baix impacte i corró a casa, augmentant la càrrega molt a poc.

Per gestionar aquesta rehabilitació i els futurs entrenaments, he muntat un stack automatitzat i self-hosted per fer-ne el seguiment, analitzar-ho i planificar-ho tot.
## L'arquitectura i l'ecosistema

![Descripció de la imatge](../../../assets/posts/cota-coach/garmin-strava-coach-diagram-5e1574.jpg)

Tot el sistema enllaça diversos components locals, automatitzacions i eines d'IA:

* **garmin-sync**: Corre al meu servidor "lumon" amb Docker + PostgreSQL. Es sincronitza amb Garmin diverses vegades al dia, fa una sincronització més lleugera cada hora i importa el meu historial d'Strava.
* **Connector MCP de "Garmin"**: Dona a Claude accés a eines per llegir l'estat, el PMC, les activitats i les anàlisis en profunditat. També té permisos d'escriptura per actualitzar el meu diari, els objectius, el calendari i enviar entrenaments estructurats directament al rellotge.
* **Aplicació web privada de Cota Coach**: Un dashboard dedicat tipus artifact amb pestanyes d'Avui, Fitness, Activitats, Anàlisi, Pla, Calendari, Diari i Coach (xat interactiu), completament localitzada tant en català com en anglès.
* **Bot de Telegram "Cota"**: S'encarrega de la comunicació diària. Envia un informe matinal, demana l'RPE, les sensacions subjectives i el nivell de dolor després de cada activitat registrada, fa un control nocturn del genoll i genera un resum setmanal cada dilluns.
* **Infraestructura i maquinari**:
  * Backups xifrats off-site a Backblaze B2.
  * Una bàscula de bany Xiaomi connectada a una pantalla ESP32, que envia automàticament les mètriques de pes i composició corporal a Garmin a través de Home Assistant.
  * Un calendari sincronitzat amb un feed iCal.

## 1. Origen i ingesta de dades

En lloc de dependre dels resums d'alt nivell de l'API, el pipeline d'anàlisi processa els fitxers d'activitat originals en brut (`.fit`, `.gpx` o `.tcx`, inclosos els comprimits amb gzip).

Aquests fitxers s'obtenen directament de Garmin o s'importen d'exportacions massives d'Strava (`strava_export*.zip` desats a `data/`, carpeta exclosa dels backups). Les activitats d'Strava sense fluxos de potència s'ingereixen i es processen sense problemes juntament amb la resta.

Fins ara, el sistema ja s'ha cruspit 1.499 activitats:
* **Córrer**: 502
* **Ciclisme de carretera**: 325
* **Trail running**: 300
* **Corró**: 169
* **Caminar**: 108
* **BTT**: 33
* **Cinta de córrer**: 16

## 2. Càrrega d'entrenament i el Performance Management Chart (PMC)

Per obtenir un PMC precís sense els biaixos propis de Garmin, la càrrega d'entrenament es calcula segons les dades disponibles:

* **Ciclisme amb potència**: El TSS es calcula directament a partir de la Normalized Power (NP) i el meu FTP personalitzat. Ignoro completament el càlcul natiu de TSS de Garmin perquè el rellotge tenia el meu FTP configurat massa alt.
* **Activitats sense potència (córrer, importacions d'Strava, etc.)**: Fa servir l'hrTSS calculat mitjançant Banister TRIMP, escalat de manera que 1 hora al llindar de lactat cardíac (LTHR) equivalgui a 100 TSS.
* **Activitats sense dades de freqüència cardíaca**: Utilitza un valor alternatiu fix de TSS per hora específic per a cada esport.
* **Mètriques de càrrega**: Segueix les convencions estàndard de TrainingPeaks amb la Chronic Training Load (CTL) en una constant de temps de 42 dies, l'Acute Training Load (ATL) en 7 dies i el Training Stress Balance (TSB).
* **Validació**: El TSS basat en potència i el basat en freqüència cardíaca mostren una correlació sòlida de 0,89–0,92 en tot el conjunt de dades.

## 3. Mètriques d'alta resolució per activitat

![Descripció de la imatge](../../../assets/posts/cota-coach/cota-coach-2-ed22b8.png)

Cada sessió es processa segon a segon a 1 Hz mitjançant `analysis.py` per extreure mètriques fisiològiques granulars:

* **Efficiency Factor (EF) i GAP**: Grade Adjusted Pace (GAP) de Minetti per batec per a córrer; Normalized Power per batec per a ciclisme quan hi ha potenciòmetre. Un punt clau: l'EF de ciclisme derivat de la potència es manté estrictament separat de l'EF basat en la velocitat.
* **Desglossament en profunditat**: Desacoblament aeròbic, ritme o potència base en freqüències cardíaques aeròbiques, VAM, zones de freqüència cardíaca ancorades a l'LTHR, millors registres i detecció automàtica de pujades de 40 m o més de desnivell positiu.

## 4. Blocs normalitzats i segments comparables (Analysis v3)

Per fer el seguiment de l'estat de forma aeròbic real en terrenys molt diferents, els entrenaments es trossegen en intervals normalitzats: blocs d'1 km per córrer i blocs de 5 minuts per a ciclisme.

Per compensar el retard fisiològic, la freqüència cardíaca es desplaça 40 segons endavant. El pipeline descarta l'escalfament, les parades completes, les baixades pronunciades i els esforços irregulars o interromputs.

Les dades que sobreviuen donen un `ref_value` net: el meu ritme a unes pulsacions estables de 150 bpm quan corro, o els watts en brut a 140 bpm sobre la bici. Això serveix com a mètrica principal de la forma cardiovascular real, emparellant cada segment amb blocs equivalents de l'últim any que comparteixen pendents i esforços similars.

## 5. Comparacions automàtiques i coincidència de rutes

* **Comparació d'activitats**: El sistema marca sessions del mateix esport amb una distància total dins d'un marge de ±15 % i un desnivell comparable, i emet un veredicte clar: *millor*, *similar* o *pitjor*.
* **Coincidència topològica**: Els recorreguts repetits, les rutes i les pujades individuals es detecten automàticament mitjançant clustering de coordenades i se'ls assignen noms llegibles a través d'OpenStreetMap.
* **Vistes de tendència**: Les mètriques de progrés s'agrupen automàticament en finestres mensuals, trimestrals i anuals.

## 6. Anàlisi de factors de rendiment (`factors.py`)

Per descobrir què hi ha realment darrere dels bons dies, l'EF de cada sessió es compara amb la mediana mòbil dels ±60 dies del voltant.

Aquest delta de rendiment es correlaciona amb:
* Durada i qualitat del son
* HRV i freqüència cardíaca en repòs
* TSB (estat de forma)
* Condicions meteorològiques històriques via Open-Meteo/ERA5
* Hora del dia
* Dies de descans previs
* Garmin Body Battery

Per filtrar el soroll, el sistema només informa dels factors que compleixen un llindar de significació estadística de z ≥ 2,5.

## 7. Anàlisi estratègica: aprenent del 2023–2025

Aplicant aquest motor als arxius històrics de Garmin i Strava, he pogut construir la meva base:

* **Polarització agressiva**: El treball de base aeròbica en Zona 1 va passar del 25 % al 55 % del volum total d'entrenament.
* **Distribució del volum**: Freqüència alta (6–7 sessions a la setmana) construïda al voltant d'una única sessió setmanal de qualitat/intensitat.
* **Estructura**: Tirades llargues els caps de setmana, complementades amb una setmana específica de descàrrega cada 4–5 setmanes.

Els resultats històrics parlen per si sols: aquest mateix enfocament em va fer baixar el temps als 10 km de 51:40 a 39:42. Mentre avanço en aquesta rehabilitació del genoll i vaig acumulant volum a casa de cara al 15/12, aquests mateixos principis basats en dades formen el full de ruta per a la tornada.
