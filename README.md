# The Sabr Space website

The website for **The Sabr Space** ([sabrspace.in](https://sabrspace.in), Instagram [@sabrspace.in](https://www.instagram.com/sabrspace.in/)): daily Qur'an and sunnah reminders for young Muslims, and our **Qur'an Reminder Jar, launching 7 January 2027**.

## What's in this repository

| Path | What it is |
|---|---|
| `index.html` | The whole site: HTML, CSS and JavaScript in one file |
| `thank-you.html` | The page shown after an order is sent |
| `assets/` | Logos (SVG) |
| `img/doodles.svg`, `img/jar3d.js` | Background doodles and the 3D jar script |
| `img/hero/k/`, `img/hero/z/`, `img/hero/zp/` | The opening scroll film: 236 + 112 frames for computers, 38 for phones |
| `img/hero/z_ink.webp`, `img/hero/z_poster.webp` | The film's ink layer and first frame |
| `img/*.jpg`, `img/*.webp` | Every photo on the site: the jar, reels, shop and posts |

Everything the live site uses is here: 496 files, about 123 MB. Open `index.html` through a web server (below), not by double-clicking it, so the opening film can load its frames.

## Run it locally

Any static file server works, for example:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## Notes

- Orders and "notify me" use Netlify Forms (`data-netlify="true"`), so the forms only send on the live site.
- The Razorpay Payment Page link goes in `RZP_LINK` near the end of `index.html`. Empty means the button stays hidden.
- Sources on the site: Qur'an from quran.com (The Clear Quran), hadith graded sahih or hasan from sunnah.com.
