---
title: "Adéu a l'app de Xiaomi amb una pantalla ESP32 de 15 € i Home Assistant"
description: "Converteix una Xiaomi Mi Scale en una bàscula intel·ligent: l'ESP32 mostra el pes i Home Assistant envia la composició corporal a Garmin. Sense app."
pubDatetime: 2026-12-05T10:15:14Z
tags: ["xiaomi", "bodycomposition", "homeassistan", "esp32"]
draft: false
lang: ca
---
Tinc una Xiaomi Mi Body Composition Scale 2 al bany. És una bàscula fiable, però està lligada a l'aplicació de Xiaomi. Obrir l'aplicació del mòbil després de cada pesada acaba sent un rotllo, i la telemetria es queda tancada dins de l'ecosistema del fabricant.

Els meus requisits eren tres: veure el meu pes immediatament en una pantalla local, separar automàticament les mesures de la meva parella de les meves i exportar totes les mètriques a Garmin Connect al costat de les meves dades d'entrenament existents. Tot el flux de treball ara funciona sense necessitat d'un telèfon intel·ligent.


![Descripció de la imatge](../../../assets/posts/xiaomi-scale-esp32-home-assistant-garmin/img-4770-5e9d60.jpg)


## The architecture

La bàscula emet trames de telemetria mitjançant Bluetooth Low Energy (BLE). Qualsevol punt d'escolta proper pot capturar aquests anuncis. L'estratègia de desplegament era senzilla: col·locar un microcontrolador al costat de la bàscula per capturar les emissions BLE, mostrar el resultat localment i reenviar la càrrega útil cap amunt.

## The hardware

- **The scale:** Una Xiaomi Mi Body Composition Scale 2 de sèrie, funcionant sense modificacions de firmware.
- **The processing unit:** Una placa de desenvolupament ESP32 barata amb una pantalla tàctil TFT a color integrada, muntada a la paret del bany. Aquestes plaques costen aproximadament 15 € i només requereixen una font d'alimentació USB estàndard.

No calen soldadures ni sensors auxiliars.


## Data flow and processing

En pujar a la bàscula, aquesta executa una mesura. Si l'usuari va descalç, també calcula la impedància elèctrica. Ambdós paràmetres s'emeten mitjançant anuncis BLE.

L'ESP32 captura les trames BLE i mostra el pes a la pantalla en qüestió de segons. Les regles d'automatització posteriors s'encarreguen de la resta:

- **User identification:** Com que el pes base de la meva parella i el meu difereixen considerablement, un paràmetre de llindar assigna la càrrega útil al perfil d'usuari correcte. Aquest llindar es gestiona mitjançant Home Assistant sense necessitat d'actualitzacions de firmware.
- **Deduplication:** La canonada accepta només la primera pesada vàlida del dia, descartant les comprovacions posteriors per evitar contaminar l'historial.
- **Composition calculation:** Tot i que l'aplicació del fabricant normalment deriva mètriques com ara el greix corporal, la massa muscular, l'aigua corporal i la massa òssia, aquestes fórmules es van reimplementar dins de Home Assistant utilitzant el pes, la impedància, l'alçada, l'edat i la taxa metabòlica basal (BMR).
- **Impedance fallbacks:** Si ens pesem portant mitjons, la mesura de la impedància falla. En aquest escenari, només es transmet el pes brut, evitant estimacions errònies.

El conjunt de dades resultant s'envia a Garmin Connect amb una marca de temps precisa que coincideix amb l'esdeveniment de pesada, alineant-se correctament amb les mètriques de carrera, les dades de son i els registres de VFC (HRV).

## The software stack

L'ESP32 executa ESPHome. En lloc de desenvolupar un firmware a mida des de zero, els components de la maquinària —pantalla, escàner BLE i sensor de la bàscula— es declaren mitjançant un fitxer de configuració YAML. ESPHome inclou de manera nativa un component per a bàscules Xiaomi BLE.

Home Assistant ingereix la càrrega útil, calcula les mètriques de composició corporal i envia les dades mitjançant la integració de l'API de Garmin Connect. A més, Home Assistant calcula mitjanes mòbils de 7 dies i tendències de 4 setmanes per mitigar la variància introduïda pels nivells d'hidratació, la ingesta de sodi o els dinars tardans.

## Operational considerations

- **BLE propagation:** El rang de recepció de l'ESP32 és crucial. Es va implementar una mètrica de diagnòstic per fer un seguiment del nombre de paquets d'anuncis rebuts per minut per supervisar l'estabilitat de l'enllaç.
- **Timestamp synchronization:** Les càrregues útils han d'incloure la marca de temps local per evitar discrepàncies de zona horària en el registre de Garmin.
- **Trend analysis:** Les fluctuacions diàries del pes requereixen avaluar les mitjanes mòbils en lloc de punts de dades aïllats.
- **Power management:** La pantalla tàctil utilitza un estat de suspensió per evitar una il·luminació no desitjada durant les visites nocturnes al bany.

## Conclusion

La implementació elimina amb èxit la dependència de l'aplicació mòbil. Pesar-se es tradueix en un feedback visual immediat a la pantalla de la paret, seguit de la ingesta automatitzada a Garmin Connect. Aquesta integració connecta una bàscula de consum estàndard amb un ecosistema de llar intel·ligent localitzat.
