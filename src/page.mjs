import { bookings, equipment, navigation, services, shorts, team, workshop as shop } from './data.mjs'
import { icon, sprite } from './icons.mjs'

const phone = shop.phone.replaceAll(' ', '')
const tel = 'tel:' + phone
const wa = 'https://wa.me/' + phone.slice(1)
const coordinates = encodeURIComponent(`${shop.latitude},${shop.longitude}`)
const route = `https://www.google.com/maps/dir/?api=1&amp;destination=${coordinates}&amp;travelmode=driving`
const mapPreview = `https://www.google.com/maps?q=${coordinates}&amp;z=16&amp;hl=en&amp;output=embed`
const external = 'target="_blank" rel="noopener noreferrer"'
const arrows = icon('arrow-up-right')
const description = 'Call Hapa Motor Works in Khutikatia, Nagaon, Assam for JCB, excavator, hydraulic and heavy truck repairs, digging work and goods transport.'
const socials = [
  ['facebook', 'Facebook', shop.facebook], ['instagram', 'Instagram', shop.instagram],
  ['youtube', 'YouTube', shop.youtube], ['whatsapp', 'WhatsApp', wa]
]

function head(base, assets) {
  const url = file => new URL(file, base).href
  const title = 'JCB & Heavy Truck Repair in Nagaon, Assam | Hapa Motor Works'
  const banner = url('workshop.jpg')
  const bannerAlt = 'Hapa Motor Works badge between a dump truck and an excavator'
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'AutoRepair',
    name: shop.name, alternateName: 'HMW', description, url: base,
    telephone: phone, email: shop.email, hasMap: shop.profile,
    logo: url('icons/512.png'), image: banner,
    sameAs: [shop.facebook, shop.instagram, shop.youtube, shop.profile],
    address: {
      '@type': 'PostalAddress', streetAddress: shop.street, addressLocality: shop.town,
      addressRegion: shop.state, postalCode: shop.postcode, addressCountry: 'IN'
    },
    geo: { '@type': 'GeoCoordinates', latitude: shop.latitude, longitude: shop.longitude },
    hasOfferCatalog: {
      '@type': 'OfferCatalog', name: 'Heavy equipment repair and bookings',
      itemListElement: [...services, ...bookings].map(({title, description}) => ({
        '@type': 'Offer', itemOffered: { '@type': 'Service', name: title, description }
      }))
    }
  }
  return `<meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${base}">
    <meta name="theme-color" content="#101215">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Hapa Motors">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta property="og:locale" content="en_IN">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="${shop.name}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${base}">
    <meta property="og:image" content="${banner}">
    ${banner.startsWith('https:') ? `<meta property="og:image:secure_url" content="${banner}">` : ''}
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${bannerAlt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${banner}">
    <meta name="twitter:image:alt" content="${bannerAlt}">
    <link rel="manifest" href="manifest.json">
    <link rel="icon" type="image/svg+xml" href="hmw.svg">
    <link rel="apple-touch-icon" href="icons/apple.png">
    <link rel="preload" href="anton.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="inter.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="${assets['site.css']}">
    <link rel="stylesheet" id="mobile-css" href="${assets['mobile.css']}"
      media="(max-width: 45rem), (pointer: coarse) and (max-height: 32rem), (display-mode: standalone)">
    <script type="application/ld+json">${JSON.stringify(schema)}</script>
    <script defer src="${assets['app.js']}"></script>`
}

const call = (label = 'Call Now') => `<a class="button primary" href="${tel}">${icon('phone')}${label}</a>`
const chat = (message = '') => `<a class="button whatsapp" href="${wa}${message ? '?text=' + encodeURIComponent(message) : ''}" ${external}>${icon('whatsapp')}WhatsApp</a>`
const directions = `<a class="button directions" href="${route}" ${external}>${icon('navigation')}Get Directions</a>`
const heading = title => `<h2><span class="stripes" aria-hidden="true"></span>${title}</h2>`
const links = Object.entries(navigation).map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')
const notice = 'We don’t offer body work, wheel patti (leaf spring) work, welding, denting or painting.'

function appBar() {
  return `<nav class="app-only app-bar" aria-label="Quick actions">
    <a href="#home">${icon('house')}Home</a>
    <a href="${tel}">${icon('phone')}Call</a>
    <a href="#videos" class="follow" aria-label="Follow us on social media"><span>${icon('play')}</span>Follow us</a>
    <a href="${wa}" ${external}>${icon('whatsapp')}WhatsApp</a>
    <a href="#contact">${icon('navigation')}Navigate</a>
  </nav>`
}

function header(assets) {
  return `<a class="skip" href="#home">Skip to content</a>
  <header class="masthead">
    <div class="wrap topbar">
      <a class="app-only back-home" href="#home" aria-label="Back to home">${icon('chevron-left')}</a>
      <div class="app-only screen-title" role="heading" aria-level="1" tabindex="-1"></div>
      <a class="logo" href="#home"><img src="${assets['hmw-horizontal.svg']}" width="182" height="54" alt="Hapa Motor Works"><span class="as-wordmark" aria-hidden="true"><b>হাপা</b>মটৰ ৱৰ্কছ</span></a>
      <nav aria-label="Main" id="navigation">${links}</nav>
      <div class="header-actions">
        <a class="phone-link" href="${tel}">${icon('phone')}<bdi>${shop.phone}</bdi></a>
        <a class="top-chat" aria-label="Chat on WhatsApp" href="${wa}" ${external}>${icon('whatsapp')}</a>
        <button type="button" class="language" aria-label="Switch to Assamese">${icon('languages')}<span lang="as">অসমীয়া</span></button>
        <button type="button" class="install primary" aria-label="Install app" hidden>${icon('download')}Install</button>
        <button type="button" class="menu-toggle" aria-controls="navigation" aria-expanded="false" aria-label="Open menu">${icon('menu')}${icon('x')}</button>
      </div>
    </div>
  </header>`
}

function hero(assets) {
  return `<section class="hero" aria-labelledby="headline">
    <div class="panorama" aria-hidden="true">
    ${equipment.map(([name], i) => `<img class="slide${i ? '' : ' current'}" src="machines/${name}.webp"
        srcset="machines/${name}-sm.webp 1080w, machines/${name}.webp 1920w" sizes="(max-width: 720px) 155vw, 100vw"
        width="1920" height="803" fetchpriority="${i ? 'low' : 'high'}" alt="">`).join('')}
    </div>
    <div class="wrap hero-content">
      <div class="intro">
        <a class="web-only location" href="${shop.profile}" ${external}>${icon('map-pin')}Khutikatia, Nagaon, Assam</a>
        <a class="app-only location workshop-location" href="#contact">${icon('map-pin')}Khutikatia, ${shop.town}${icon('chevron-down')}</a>
        <h1 id="headline" tabindex="-1">JCB &amp; Truck <span>Repair Experts</span></h1>
        <p>Mechanical, hydraulic and engine repairs for JCBs, excavators, heavy trucks and dumpers.</p>
        <div class="actions">${call()}${chat()}${directions}</div>
      </div>
      <div class="machine">
        <button type="button" class="stage">
          <canvas aria-hidden="true" data-module="./${assets['excavator.js']}"></canvas>
          <span class="visually-hidden">A hydraulic leak stops the JCB. The operator calls Hapa Motor Works. A mechanic tightens the hose fitting and the JCB resumes digging.</span>
        </button>
        <span class="leak-alert" aria-hidden="true">${icon('droplet')}Hydraulic leak</span>
        <div class="call-bubble" hidden>
          <span>${icon('phone-call')}Calling…</span>
          <strong>${shop.name}</strong>
          <bdi>${shop.phone}</bdi>
        </div>
        <button type="button" class="playback">
          <span data-action="pause">${icon('pause')}<span class="visually-hidden">Pause</span></span>
          <span data-action="play" hidden>${icon('play')}<span class="visually-hidden">Play</span></span>
          <span data-action="replay" hidden>${icon('rotate-ccw')}<span class="visually-hidden">Replay</span></span>
        </button>
      </div>
      <div class="gallery" role="group" aria-label="Equipment photos">
        <button type="button" aria-label="Previous photo" data-step="-1">${icon('chevron-left')}</button>
        <div class="indicators">
          ${equipment.map(([,title], i) => `<button type="button" aria-label="${title}" aria-pressed="${i === 0}" data-index="${i}"></button>`).join('')}
        </div>
        <button type="button" aria-label="Next photo" data-step="1">${icon('chevron-right')}</button>
        <span class="visually-hidden" role="status"></span>
      </div>
    </div>
  </section>`
}

function dashboard(assets) {
  return `<div id="home">
    ${hero(assets)}
    ${directory()}${rentals()}
    <div class="app-only workshop-links">
      <a href="${route}" ${external}>${icon('navigation')}Directions</a>
      <a href="#team">${icon('users-round')}Our team</a>
    </div>
  </div>`
}

function directory() {
  return `<section id="services" class="section wrap">
    <div class="section-top">
      <h2><span class="stripes" aria-hidden="true"></span><span class="web-only">Our Services</span><span class="app-only">Repair services</span></h2>
      <button class="text-button" data-service="all" aria-haspopup="dialog"><span class="app-only">View all</span><span class="web-only">View all services</span>${icon('arrow-right')}</button>
    </div>
    <div class="services">
      ${services.map(s => `<button type="button" class="service-card" data-service="${s.id}" aria-haspopup="dialog">
        <img src="machines/${s.photo}.webp" loading="lazy" width="480" height="340" alt="">
        <span>${s.title}</span>${arrows}${icon('chevron-right')}
      </button>`).join('')}
    </div>
    <div class="exclusions">${icon('info')}<p>${notice}</p></div>
  </section>`
}

function serviceDetails() {
  return `<dialog id="details" aria-labelledby="details-title">
    <div class="sheet-title">
      <h2 id="details-title">All services</h2>
      <form method="dialog"><button aria-label="Close services" autofocus>${icon('x')}</button></form>
    </div>
    <div class="service-list">
      ${services.map(s => `<article id="details-${s.id}" data-enquiry="${s.enquiry}">
        <h3>${s.title}</h3><p>${s.description}</p>
        <ul>${s.jobs.map(job => `<li>${icon('check')}${job}</li>`).join('')}</ul>
      </article>`).join('')}
      <p>Workshop repairs with heavy vehicle parking.</p>
      <p class="detail-note">${notice}</p>
    </div>
    <div class="quote">
      <p>Contact us for a quote and a repair time.</p>
      <div class="actions">${call()}${chat()}</div>
    </div>
  </dialog>`
}

function rentals() {
  return `<section class="section bookings" id="bookings"><div class="wrap">
    <div class="web-only">${heading('JCB & Truck Bookings')}</div>
    <h2 class="app-only">Equipment hire</h2>
    <div class="app-only hire-options">
      ${bookings.map(b => `<button data-enquiry-id="${b.id}" aria-haspopup="dialog">
        <img src="machines/${b.photo}.webp" alt="" width="64" height="52">
        <span><strong>${b.label}</strong>${b.summary}</span>${icon('chevron-right')}
      </button>`).join('')}
    </div>
    <div class="booking-grid">
      ${bookings.map(b => `<article>
        <img loading="lazy" src="machines/${b.photo}.webp" width="600" height="320" alt="">
        <div class="booking-content">
          <h3>${b.title}</h3><p>${b.description}</p>
          <strong>${icon('calendar-days')}${b.note}</strong>
          <div class="actions">${call(b.action)}${chat(b.enquiry)}</div>
        </div>
      </article>`).join('')}
    </div>
  </div></section>`
}

function enquiryDetails() {
  return `<dialog id="enquiry" aria-labelledby="enquiry-title">
    <div class="sheet-title">
      <h2 id="enquiry-title"></h2>
      <form method="dialog"><button aria-label="Close" autofocus>${icon('x')}</button></form>
    </div>
    ${bookings.map(item => `<article id="enquiry-${item.id}" data-title="${item.title}" data-enquiry="${item.enquiry}" hidden>
      <img src="machines/${item.photo}.webp" alt="" loading="lazy">
      <p>${item.description}</p><strong>${item.note}</strong>
    </article>`).join('')}
    <div class="quote"><div class="actions">${call()}${chat()}</div></div>
  </dialog>`
}

function profiles() {
  const accounts = [
    ['facebook', 'Facebook', shop.facebook, 'HapaMotorWorks', 'Follow'],
    ['instagram', 'Instagram', shop.instagram, '@hapamotorworks', 'Follow'],
    ['youtube', 'YouTube', shop.youtube + '?sub_confirmation=1', '@hapamotorworks', 'Subscribe']
  ]
  return `<div class="app-only profiles">
    ${accounts.map(([key, name, url, handle, action]) => `<a href="${url}" ${external}>
      ${icon(key)}<span><strong>${name}</strong>${handle}</span><b>${action}</b>
    </a>`).join('')}
  </div>
  <h2 class="app-only">Featured Shorts</h2>`
}

function videos() {
  return `<section class="section videos wrap" id="videos">
    ${profiles()}
    <div class="social">
      ${heading('Repair Videos')}
      <p>We share JCB and heavy equipment repair videos with mechanics and operators across India. Follow our workshop in Assam on Facebook.</p>
      <a class="button facebook" href="${shop.facebook}" ${external}>${icon('facebook')}Watch on Facebook ${arrows}</a>
      <div class="networks">${socials.slice(1).map(([key, label, link]) => `<a href="${link}" ${external}>${icon(key)}${label}</a>`).join('')}</div>
    </div>
    <div class="shorts">
      ${shorts.map(video => `<a href="https://www.youtube.com/shorts/${video.id}" ${external} aria-label="${video.title} on YouTube">
        <img loading="lazy" referrerpolicy="no-referrer" src="https://i.ytimg.com/vi/${video.id}/hqdefault.jpg" alt="" width="480" height="360">
        <span class="play">${icon('play')}</span>
        <span class="caption">${video.title} ${arrows}</span>
      </a>`).join('')}
    </div>
    <div class="app-only reels">
      <h2>More videos</h2>
      <a href="${shop.facebook}reels/" ${external}>${icon('facebook')}Facebook Reels ${arrows}</a>
      <a href="${shop.instagram}reels/" ${external}>${icon('instagram')}Instagram Reels ${arrows}</a>
    </div>
  </section>`
}

function crew(assets) {
  return `<section class="section team" id="team"><div class="wrap">
    ${heading('Meet the Team')}
    <div class="people">${team.map(({role, photo}) => `<figure>
      <div class="portrait">${photo
        ? `<img src="${assets[`team/${photo}.webp`]}" width="500" height="500" alt="" loading="lazy">`
        : `<div class="pending">${icon('user-round')}Photo pending</div>`}</div>
      <figcaption>${role}</figcaption>
    </figure>`).join('')}</div>
  </div></section>`
}

function contact() {
  return `<section id="contact" class="section contact"><div class="wrap contact-grid">
    <div class="visit">
      ${heading('Visit the Workshop')}
      <div class="app-only map-preview">
        <div class="map-offline">
          ${icon('map-pin')}
          <strong role="status">Map offline</strong>
          <span>${shop.latitude}° N · ${shop.longitude}° E</span>
          <button type="button" hidden>${icon('refresh-cw')}Retry map</button>
        </div>
        <iframe title="Google Maps location of ${shop.name}" data-src="${mapPreview}"
          referrerpolicy="strict-origin-when-cross-origin" allowfullscreen hidden></iframe>
      </div>
      <address><strong>${shop.name}</strong><br>${shop.street}<br>${shop.town}, ${shop.state} ${shop.postcode}, India</address>
      <p class="parking">${icon('circle-parking')}Dedicated parking for heavy vehicles</p>
      <div class="actions">
        ${directions}
        <button class="app-only share-location" aria-label="Share location" hidden>${icon('share-2')}</button>
        <a class="profile" href="${shop.profile}" ${external}>Google Business Profile ${arrows}</a>
      </div>
      <span class="app-only location-status" role="status"></span>
    </div>
    <div class="reach">
      <h3>Contact us</h3>
      <a href="${tel}">${icon('phone')}<bdi>${shop.phone}</bdi>${arrows}</a>
      <a href="${wa}" ${external}>${icon('whatsapp')}Chat on WhatsApp${arrows}</a>
      <a href="mailto:${shop.email}">${icon('mail')}${shop.email}${arrows}</a>
    </div>
  </div></section>`
}

function footer() {
  return `<footer><div class="wrap">
    <img src="hmw.svg" alt="" width="58" height="58" loading="lazy">
    <span>© ${new Date().getFullYear()} Hapa Motor Works</span>
    <button class="install" hidden>${icon('download')}Install app</button>
    <a href="#home">Back to top ${icon('arrow-up')}</a>
  </div></footer>
  ${appBar()}
  <dialog id="install-help" aria-labelledby="install-title">
    <div class="sheet-title"><h2 id="install-title">Install the app</h2><form method="dialog"><button autofocus aria-label="Close instructions">${icon('x')}</button></form></div>
    <p id="install-apple">In Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Tap <strong>Add</strong> to keep Hapa Motor Works on your phone.</p>
    <p id="install-browser">Open your browser’s menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. If neither appears, open this page in Chrome.</p>
  </dialog>`
}

export function renderPage(base, assets) {
  const content = `${header(assets)}<main>${dashboard(assets)}${videos()}${crew(assets)}${contact()}</main>${footer()}${serviceDetails()}${enquiryDetails()}`
  return `<!doctype html>
<html lang="en-IN">
  <head>${head(base, assets)}</head>
  <body>${sprite()}${content}</body>
</html>`
}
