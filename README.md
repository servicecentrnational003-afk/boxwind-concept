# Boxwind

A concept site for a made-up balloon company in Albuquerque. A balloon has no steering wheel: every height has its own wind, so you steer by going up or down.

- **The field:** hold the button. Cold air first, then the flame, and the balloon stands up. Beside it are the real winds at five heights for the next flying morning.
- **The flight:** keep holding and it goes through the clouds. Pick a height to pick a direction, open the paper chart to see your path, and land on the white cross.
- **The booking:** ten balloons are the next ten mornings and lean by the real 7 am forecast. The ones lying on the grass have too much wind. Take one, seat eight people in a basket seen from above, keep it level and hold the burner.

Live: https://servicecentrnational003-afk.github.io/boxwind-concept/

How to use it, in a minute and a half: [promo/boxwind-how-to-en.mp4](promo/boxwind-how-to-en.mp4), with Russian and English captions: [promo/boxwind-how-to-ru.mp4](promo/boxwind-how-to-ru.mp4).

Plain HTML, CSS and JavaScript with WebGL2, no build step. Run it with any static server, for example `python -m http.server`.

| File | What it does |
| --- | --- |
| `js/main.js` | the field: inflating, lifting off, leaving through the cloud |
| `js/view.js` | WebGL: the balloon standing up, the flame, the cloud letters |
| `js/flight.js` | the flight: winds, heights, panel, landing |
| `js/sky.js` | WebGL: the valley from above, clouds at five heights, the folding chart |
| `js/chart.js` | prints the paper chart |
| `js/book.js`, `js/field.js`, `js/basket.js` | the booking: ten balloons, the camera over the basket, the people |
| `js/winds.js` | the forecast |
| `tools/` | cuts the pictures |

The forecast comes live from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). If it does not load, the site shows example winds and says so.

The company, the prices and the flights are invented; the booking sends nothing. The photos were made with AI. The font is Anybody by Tyler Finck (SIL Open Font License).
