# OurFamilyHub på nett

Kilden er OurFamilyHub Design System fra Claude Design, publisert 1. desember og hentet 16. desember 2026. Den fullstendige pakken ligger i appens private prosjektdokumentasjon. Nettstedet bruker bare ressursene det trenger.

Koble til `design/styles.css` før sidens egne stiler. Filen og verdiene i `tokens/colors.css`, `typography.css`, `spacing.css` og `effects.css` kommer uendret fra eksporten. `tokens/fonts.css` laster de to variable skriftene lokalt. Kilde er [Fredoka](https://github.com/google/fonts/tree/main/ofl/fredoka) og [Plus Jakarta Sans](https://github.com/google/fonts/tree/main/ofl/plusjakartasans). Lisensene følger fontfilene.

- Bruk `icon.png` ved siden av OurFamilyHub i Plus Jakarta Sans 700. Ikonet er identisk med `assets/logo-icon.png` i eksporten.
- Bruk Fredoka i overskrifter og stjernetall. Bruk Plus Jakarta Sans i brødtekst og vanlige knapper.
- Bruk stjernehimmelen, glasskort, emojier, rosa og gull i den delte nettvisningen. De svarte listeflatene er beregnet på innstillinger i iOS.
- Del `design/plan.css` mellom norsk og engelsk demo. Filen bruker oppskriftene fra webmalen, Button, GlassCard, ProgressBar og Eyebrow i vanlig HTML og CSS.

Ved ny eksport må du verifisere filene før du oppdaterer kontrollsummene i `test/design.test.mjs`. Test begge språk på mobil og stor skjerm, med og uten redusert bevegelse. Kontroller at demoene fremdeles kan åpnes uten å hente fonter eller sende skjemainnhold til eksterne tjenester.
