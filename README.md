# Hapa Motor Works

A one-page static PWA for a heavy equipment and truck workshop in Khutikatia, Nagaon. The page uses semantic HTML, local fonts, CSS and browser JavaScript. Node runs the build and tests. Production hosting only needs to serve static files.

## Run locally

Use Node 22.18 or later and npm.

```sh
npm ci
npm run dev
```

Open [the development site](http://127.0.0.1:5173). The server watches the sources and rebuilds on save. Refresh the page to see changes. This mode skips service worker registration to avoid stale files during editing.

For [the installable preview](http://127.0.0.1:4173), use the production build.

```sh
npm run build
npm run preview
```

## Publish

The production URL defaults to `https://hapamotorworks.com/`. If the address changes, set `SITE_URL` to the full public URL, including any subdirectory, when building. The build uses it for the canonical URL, link previews, structured data, robots.txt and the sitemap. Open Graph and X cards use `workshop.jpg`, a 1200 × 630 JPEG built from [the Hapa Motor Works banner](brand/banner.png).

```sh
SITE_URL=https://hapamotorworks.com/ npm run build
```

Serve the **contents of dist/** over HTTPS. Keep the worker and manifest beside index.html. Allow the browser to revalidate sw.js. A new worker takes over when tabs using the previous version close. The app caches the local site, service directory and contact information after its first online visit. Videos, Maps and WhatsApp require their respective network services. Phone calls use the device dialler.

The download icon beside the language switch opens the native installation prompt or browser instructions. On iPhone, open the page in Safari, select Share and choose Add to Home Screen. Installed standalone sessions hide the install controls.

## Homepage and languages

The Three.js backhoe story runs once in 27.6 seconds. The rear arm digs and swings a load to the side. A leaking hydraulic connection stops the machine. With the bucket grounded, the mechanic tightens the fitting and steps clear before digging resumes. Three taps during the opening digging sequence start the repair early. The operator’s call is part of the animation. No outgoing call is placed. Playback pauses when the scene is offscreen. Reduced-motion visitors can start it with Play. The equipment photo remains available without WebGL 2.

[Playback](src/excavator.js) targets 24 fps with a 360,000-pixel limit, or 20 fps and 135,000 pixels when the device reports limited memory, four or fewer logical processors, or data saver mode. [The timeline](src/story.js) coordinates the [digging stroke](src/motion.js), [backhoe](src/machine.js), [gravel](src/earth.js) and [crew](src/crew.js).

The header switches between English and অসমীয়া. [The language module](src/language.js) remembers the choice when storage is available. Add corresponding plain text entries to [the Assamese dictionary](src/assamese.mjs) when changing the copy. Keep the digits 0–9 in both languages.

## Edit the website

- [src/data.mjs](src/data.mjs) holds workshop details, coordinates, service lists, booking text, staff roles and video IDs. Both supplied Maps short links resolved to the same workshop. Both Get Directions buttons request driving directions to 26.3410246, 92.6678626 and let Maps supply the starting point. To test in an Android emulator, set its simulated location near Nagaon or enter a local starting point in Maps. The Google Business Profile uses the original share link.
- The team appears in the order listed in [src/data.mjs](src/data.mjs), with the founder first and the manager second. Each member’s photo field refers to a transparent 500 × 500 WebP in [assets/team](assets/team) by filename without its extension.
- [src/page.mjs](src/page.mjs) renders the page, metadata, AutoRepair structured data and individual service and booking links. The service list is available to future page templates. WhatsApp drafts open for the customer to review and send. No enquiry form or brand landing pages are included.
- [src/site.css](src/site.css) controls the base layout. Phones and installed sessions use [src/mobile.css](src/mobile.css) for the dashboard, sheets and bottom actions. [src/app.js](src/app.js) reads the stylesheet's media query to switch between screen navigation and desktop section links. The **Follow us** tab opens `#videos`. The **Navigate** tab and the location above the homepage headline both open `#contact`. The map loads on that screen when online. The address, coordinates and contact details are available offline after the first visit.
- [brand/hmw.svg](brand/hmw.svg) is the master badge. Run `node scripts/brand.mjs` to regenerate the horizontal SVG and 2048 px PNG from its labelled groups. The site uses the horizontal mark in the header, the badge for icons and the [banner](brand/banner.png) for social previews.
- [brand/portraits](brand/portraits) contains full-resolution AI-assisted edits of the supplied staff photos. Check likenesses before publishing. The generated equipment scenes illustrate the services. The educational videos and their preview images link to the actual workshop channel. See [artwork sources and prompts](brand/artwork.md).

## Verification

```sh
npm test
npx playwright install webkit
ENGINE=webkit npm test
```

The default suite uses installed Google Chrome. Set `CHROME_CHANNEL=chromium` to use a Playwright Chromium installation instead. The suite uses isolated browser profiles, a loopback server and no live customer enquiries. With the development server running, `node scripts/inspect.mjs` captures temporary screenshots for visual checks.

| Area | What was checked |
| --- | --- |
| Accessibility | axe-core on the page and service dialog at 320 and 1440 px, keyboard traversal, focus restoration, Escape and contact links |
| Layout | 20 widths from 320 to 1920 px in English and Assamese, portrait and landscape controls, scroll targets, card overflow and sticky actions |
| Copy | Repair categories, exclusions, availability, Maps destination, phone number and WhatsApp message context |
| Typography and colour | Local Anton, Inter and Noto Sans Bengali rendering, mobile captions, heading wraps and automated contrast checks |
| Visual details | Header and app artwork, portraits, image cropping, loaded and unavailable video previews |
| Motion | Manual gallery controls, simulated swipe, rapid reversals and reduced motion |
| Installation | Chrome installability, icon dimensions, iPhone help and offline reload in both Chrome and WebKit |

The automated checks use desktop engines and mobile emulation. Physical phone installation, screen reader announcements, carrier calls, outgoing messages, field performance and a live domain are outside these local checks.
