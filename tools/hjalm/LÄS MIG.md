# Hjälmen på sponsorsidan

Hjälmen i sektionen "Här syns ni på matchstället" är en 3D-modell som är
ritad i kod (`helmet.js`) och renderad i förväg till 23 bildrutor, en var
femte grad från 0 till 110 grader. Sidan visar bara bildrutorna, så
besökaren laddar aldrig ner någon 3D-motor. Sponsormärkena ligger inte i
bildrutorna utan läggs på av `kit-zones.js`.

Mappen behövs bara om hjälmens form, färg eller vinklar ska ändras.

## Rendera om

```
cd tools/hjalm
npm install three@0.160.0 playwright
python3 -m http.server 8124 &
node rendera.js          # skriver out/000.png … out/110.png och out/info.json
python3 till_webp.py     # beskär och sparar till assets/kit/hjalm/
```

Om kameran eller märkenas läge ändras: kopiera `vp`, `pos` och hörnen från
`out/info.json` till `VP`, `CAM` och `MARKS` i `kit-zones.js`.

## Byta till riktiga foton

Reglaget fungerar med vilka bildrutor som helst. Fotografera hjälmen från
samma höjd var femte grad (framifrån till snett bakifrån), frilägg bilderna
och spara dem med samma namn och storlek i `assets/kit/hjalm/`. Märkenas
läge behöver då justeras i `kit-zones.js`.
