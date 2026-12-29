# Kysten

Et norsk ordspill langs kystruten fra Bergen til Kirkenes, med 34 anløp. Du får fem spørsmål og har 25 sekunder på hvert. Du skriver svaret fritt, og en AI-dommer avgjør om det er riktig og hvor langt skipet seiler.

- **Dagens seilas:** de samme fem spørsmålene for alle, hentet fra `public/js/data.js`. 75 spørsmål gir 15 dager uten gjentakelse.
- **Fri seilas:** AI lager et nytt spørsmål for hver havn du kommer til, gjerne med ditt eget tema.
- **Protester:** er du uenig med dommeren, kan du forklare hvorfor, én gang per spørsmål.

| Svar | Nautiske mil |
|---|---|
| Rett utenfor kaia | 25 |
| God fart | 75 |
| Godt navigert | 150 |
| Langt til havs | 210 |
| Gullfangst | 250 |

## Legg spillet på nett (Vercel)

GitHub Pages holder ikke, fordi AI-nøkkelen må ligge skjult på en server.

1. Lag en API-nøkkel på https://platform.claude.com og sett en månedlig forbruksgrense der.
2. Logg inn på https://vercel.com med GitHub, velg **Add New → Project** og importer `kysten`.
3. Under **Environment Variables** legger du inn `ANTHROPIC_API_KEY` med nøkkelen. Trykk **Deploy**.

Legg aldri nøkkelen i koden. `KYSTEN_MODEL` kan settes for å bytte modell (standard er `claude-sonnet-5-6`).

## Endre spillet

- Spørsmål, gullsvar, havner og poeng: `public/js/data.js`
- Hvor streng dommeren er: `public/js/prompts.js`
- Utseende: `public/style.css` og `public/js/scene.js`

Kjør lokalt med `npm start` (Node 22) og test med `npm test`.

Uoffisielt spill uten tilknytning til Hurtigruten, Havila Kystruten eller Topptur. Avstandene er omtrentlige.
