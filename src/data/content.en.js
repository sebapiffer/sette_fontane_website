// Testi inglesi. Stessa struttura di content.js, ma SOLO i testi: immagini, id,
// ancore, indirizzi e contatti restano là, e lib/lingua.js fonde i due. Gli
// elenchi si abbinano per posizione. Una voce che qui manca esce in italiano:
// cambiando un testo in content.js va cambiato anche qui.

export const interfaccia = {
  descrizione:
    'Sette Fontane is Davide and Andrea’s estate in Giovo, Val di Cembra: organic farming, traditional Trentino pergolas and San Florian, our Müller Thurgau.',
  lingua: 'Language',
  caricamento: 'Loading Sette Fontane',
  logo: 'Sette Fontane logo: seven drops of water',
  logoInizio: 'Sette Fontane — top of page',
  logoHome: 'Sette Fontane — back to home',
  menuApri: 'Open menu',
  menuChiudi: 'Close menu',
  menu: 'Main navigation',
}

export const titoliPagina = {
  '/': 'Sette Fontane — Organic estate and winery in Giovo, Trentino',
  '/scopri-azienda': 'The estate — Sette Fontane',
  '/chi-siamo': 'About us — Sette Fontane',
  '/scopri-territorio': 'The land — Sette Fontane',
}
export const titoloNonTrovata = 'Page not found — Sette Fontane'

export const nonTrovata = {
  eyebrow: 'Error 404',
  titolo: 'This page does not exist',
  testo: 'The address may have changed or contain a mistake.',
  cta: 'Back to home',
}

export const nav = {
  saltaAlContenuto: 'Skip to content',
  links: [
    { label: 'Home' },
    { label: 'The estate' },
    { label: 'About us' },
    { label: 'The land' },
    { label: 'San Florian' },
    { label: 'Contact' },
  ],
}

export const verificaEta = {
  titolo: 'Welcome',
  domanda: 'Are you 18 or over?',
  si: 'Yes',
  no: 'No',
  nota: 'Drink responsibly',
  rifiuto: {
    titolo: 'We’re sorry',
    testo:
      'This site is about wine and alcoholic drinks: access is reserved for people aged eighteen or over. We’ll be waiting for you, a few harvests from now.',
    indietro: 'I made a mistake, go back',
  },
}

export const cookie = {
  testo:
    'This site uses no cookies: no analytics, no profiling, no third-party services following you around.',
  nota: 'All that stays in your browser is the confirmation of your age and of this message, so we don’t have to ask on every visit.',
  bottone: 'Got it',
  etichetta: 'Cookie notice',
}

export const hero = {
  eyebrow: 'Organic estate and winery',
  scrollHint: 'Scroll',
}

export const azienda = {
  // Corto: a 360 px accanto c'è una foglia del viticcio.
  eyebrow: 'The maso',
  title: 'The land our grandfather tended with care',
  paragraphs: [
    'Beneath the rows of the age-old Trentino pergola, among the vines of Maso Sette Fontane in Giovo, we grew up chasing the summer. It was there, amid the scent of must and hands marked by work, that our passion was born — and it is from there that we chose to begin again.',
    'Today we look after that history with fully organic farming, because we believe in a land to be listened to, respected and left more alive than we found it.',
  ],
  cta: 'Discover the estate',
  image: {
    alt: 'Maso Sette Fontane seen from above, between the vine rows and the woods of Giovo',
  },
}

export const chiSiamo = {
  eyebrow: 'About us',
  title: 'Two brothers with the same dream',
  people: [
    {
      role: 'A little vineyard, a lot of cellar',
      bio: 'A winemaker trained at the Fondazione Edmund Mach. In the cellar he guides the evolution of every wine; in the vineyard he never hesitates to climb on the tractor. Science, sensitivity and muddy boots: the artisan soul of Maso Sette Fontane.',
      image: { alt: 'Davide Moser leaning on the tractor, among the estate’s vines' },
    },
    {
      role: 'Vineyard, marketing and more',
      bio: 'With a diploma from the Fondazione Mach and studies in Food Science, he combines precision and creativity: he personally tends every detail among the vines and turns the work in the field into tomorrow’s marketing and communication.',
      image: { alt: 'Andrea Moser in front of the tractor, among the estate’s vines' },
    },
  ],
  cta: 'Meet us',
}

export const territorio = {
  eyebrow: 'The land',
  text: 'Carved into the steep terraces of Giovo, the Val di Cembra is the home of a heroic and authentic viticulture. Here, between sharp swings in temperature and alpine breezes, the vines sink their roots into a unique mosaic of porphyry and limestone. It is a landscape drawn by dry-stone walls, where the steepness of the mountain meets the patient care of manual work.',
  cta: 'Discover the land',
  image: {
    alt: 'The Adige Valley seen from the estate’s vineyards, framed by its mountain peaks',
  },
}

// Le due parti non devono superare in larghezza "La nostra": a 360 px
// sparirebbero i fili ai lati del titolo (vedi TitoloCantina).
export const vini = {
  title: 'Our cellar',
  titleParts: ['Our', 'cellar'],
}

export const sanFlorian = {
  eyebrow: 'Where it all began',
  intro:
    'Our first wine takes its name from the church that watches over the vineyards of Giovo. This bottle tells the story of our Trentino: the memory of an ancient tradition and the courage of a new generation looking far ahead.',
  cta: 'Taste San Florian',
  formato: 'Bottle size',
  immagine: (formato) => `Bottle of San Florian, ${formato.label} ${formato.volume}`,
  dialogo: 'San Florian — tasting notes and technical details',
  formats: [{ label: 'Rhine', volume: '0.75 L' }, { volume: '1.5 L' }],
  degustazione: {
    titolo: 'Tasting notes',
    testo:
      'The nose shows notes of tropical fruit, citrus and white flowers. The palate has a marked verticality, supported by fitting depth; the finish perfectly mirrors the aromas found on the nose.',
  },
  scheda: [
    { label: 'Grapes' },
    { label: 'Area' },
    { label: 'Soil', value: 'Silty, porphyritic' },
    { label: 'Ageing', value: 'Steel, on the lees' },
    { label: 'Alcohol', value: '12% vol.' },
    { label: 'Serving' },
  ],
  chiudi: 'Back to the cellar',
  acquisto: {
    etichetta: 'Contact us to buy',
    oggetto: (formato) => `Purchase enquiry — San Florian ${formato.label} ${formato.volume}`,
    corpo: (formato) =>
      [
        'Hello,',
        '',
        `I would like some information about buying San Florian in the ${formato.label} bottle (${formato.volume}).`,
        '',
        'Number of bottles: ',
        'Full name: ',
        'Delivery address or pick-up at the winery: ',
        'Phone: ',
        '',
        'Thank you,',
      ].join('\n'),
  },
  storia: {
    hint: 'Scroll to read more',
    titolo: 'Where it all began',
    paragrafi: [
      'At the age of 16 we made our first attempts at winemaking, with small quantities of grapes “stolen” from our grandfather. Six harvests later, with our technique refined and many friends encouraging us, we decided to get serious, using for the first time grapes we had grown ourselves.',
      'The name San Florian comes from the wish to find a common thread for our four Müller Thurgau vineyards, set around the village of Valternigo. Besides soil and variety, what these vineyards share is the view of the beautiful little church of San Floriano, which overlooks the whole municipality of Giovo.',
      'The label, conceived by the renowned fashion designer and great friend of ours Mirco Giovannini and brought to life by graphic designer Pierluigi Cambrini, draws its inspiration from the church itself and its distinctive features: it keeps a close bond with the history of the place and the land, while adding a modern, youthful note.',
    ],
  },
}

export const scopriAziendaPage = {
  eyebrow: 'The estate',
  title: 'The story of our maso',
  intro: [
    'Above the Colline Avisiane hills, at an altitude of 500 metres, lies Maso Sette Fontane — a maso is a traditional Trentino mountain farmstead — where vines have been putting down roots since 1734. Its name, “seven springs”, recalls an ancient legacy tied to the natural water sources that nourish this high-altitude land. Our family has lived here since the 1950s, and in 2022 the baton passed to us, continuing a journey that has embraced the principles of organic farming since 2010.',
    'For us, organic farming is a choice that runs deep in who we are, made easier by the estate’s single, unbroken plot. We avoid synthetic substances and rely solely on natural soil improvers to feed the land, respecting its life cycles and safeguarding the biodiversity and the springs around us.',
    'Every bottle of ours holds centuries of farming history, the patience of manual work and a daily pact with the environment. We farm this land with respect for those who worked it before us, committed to handing future generations a healthy, authentic and living ecosystem.',
  ],
  gruppo: {
    alt: 'Maso Sette Fontane and its vineyards seen from above',
    caption: 'Maso Sette Fontane, on the Colline Avisiane hills at 550 metres',
  },
  blocchi: [
    {
      eyebrow: 'Our philosophy',
      titolo: 'Working in step with the vineyard',
      testo: [
        'Farming Maso Sette Fontane takes the art of listening and daily observation of the plants and of the dolomitic soil that feeds them. We avoid forcing things with machinery and favour care by hand: a constant dialogue with the vine, from the first cut of winter pruning to the rigorous selection of bunches at harvest.',
        'We follow the lie of the land and the microclimate of the Colline Avisiane so that the vineyard can express its natural energy. One aspect we consider fundamental is managing the age of the vines: we accompany our plants as they grow old, to ensure wines of superior quality and personality.',
        'We believe in minimal intervention, in the field and in the cellar alike, letting soil and climate express their true identity. We fall in with the slow rhythm of nature, finding the very essence of our wines in the balance between craftsmanship and the passing of the seasons.',
      ],
      image: { alt: 'Bunches of Müller Thurgau ripening among the rows' },
    },
    {
      eyebrow: 'Our values',
      titolo: 'Why quality comes before quantity',
      testo: [
        'We have made a conscious choice to produce little and produce it well, keeping yields below 9 tonnes per hectare to put quality first, without compromise. Concentrating the plant’s energy on fewer bunches lets us bring out the aromatic concentration, balance and expressiveness of high-altitude viticulture.',
        'Maso Sette Fontane is not just soil and vine rows, but the result of the work of people who put hands, head and heart into what they do. We are proud to belong to a human and social fabric that has safeguarded the wine culture of these hills for generations, and that passion is reflected in every choice we make.',
        'We look to the future moving at nature’s pace, with our feet firmly on the ground. While our reserves rest in the cellar, evolving without haste, we keep on experimenting and listening to the vineyard, creating wines able to tell our story and stand the test of time.',
      ],
      image: { alt: 'Bottles lying in the cellar, their corks branded Sette Fontane' },
    },
  ],
}

export const chiSiamoPage = {
  eyebrow: 'The people',
  title: 'About us',
  intro: 'the people at the heart of our estate',
  image: {
    alt: 'The whole group in front of the tractor, on the terraces with the valley behind them',
    caption: 'The people who work at the maso, in the vineyard and in the cellar',
  },
  persone: [
    {
      ruolo: 'A little vineyard, a lot of cellar',
      paragrafi: [
        'I’m Davide Moser, I’m 22, and my passion for viticulture goes back a long way: I inherited it from my grandfather, who tended these same vines with obsessive dedication and absolute precision.',
        'After attending the historic Fondazione Edmund Mach in San Michele all’Adige, I completed my training and became a winemaker.',
        'Today, at Maso Sette Fontane, I combine the rigour of my profession with hands-on care at every stage: you’ll find me in the cellar guiding the wine as it evolves, or out in the vineyard at the wheel of the tractor, skilfully looking after the legacy handed down to me.',
      ],
      image: { alt: 'Davide Moser leaning on the tractor, among the estate’s vines' },
    },
    {
      ruolo: 'Vineyard, marketing and more',
      paragrafi: [
        'I’m Andrea Moser, I’m 18, and my bond with this land goes back a long way, inspired by the obsessive care with which our grandfather always tended these rows.',
        'After earning my diploma at the Fondazione Edmund Mach in San Michele all’Adige, I chose to continue my studies by enrolling in Food Science at university.',
        'At Maso Sette Fontane I’m the operational brain in the field: I plan and personally carry out every task among the vines, ensuring the highest quality in the vineyard. I’m also a solid, constant help in the cellar, where I bring my scientific outlook together with the family passion.',
      ],
      image: { alt: 'Andrea Moser in front of the tractor, among the estate’s vines' },
    },
  ],
  radici: {
    eyebrow: 'Our roots',
    citazione: 'Our grandfather’s values',
    paragrafi: [
      'Our passion for wine grew as we watched the hands of our grandfather Silvino, a simple man guided by an unshakeable dedication to the land. The story of our estate starts from just half a hectare, worked with toil and respect for nature.',
      'Day after day he managed to turn those few rows into a real dream, eventually reaching six hectares and our beloved maso. Growing up at his side, we learned to listen to the vineyard and to understand the value of waiting, and a love of viticulture was born in us both.',
      'Today we take up his baton to make wine with the same authenticity. In every bottle we hold the legacy of a man who started from nothing, and the story of a passion that lives on.',
    ],
    foto: {
      alt: 'Grandfather Silvino with his two grandsons in front of the stove, teaching them to tie vine shoots',
      caption: 'Moments with our grandfather Silvino',
    },
  },
}

export const scopriTerritorioPage = {
  eyebrow: 'The land',
  title: 'The Cembra Valley',
  image: {
    alt: 'The Cembra Valley at sunset: the village of Giovo, the vine terraces and the Brenta peaks',
    caption: 'The area’s terraces at sunset, with the Brenta Dolomites on the horizon',
  },
  paragraphsEyebrow: 'landforms and landscape',
  paragraphsTitle: 'The view from our vines',
  paragraphs: [
    'From the heights of Maso Sette Fontane, the eye opens onto one of the most striking panoramas in Trentino. Set on a natural balcony, the maso looks down over the Adige Valley, following the silver ribbon of the river as it flows slowly along the valley floor. On the horizon the view ranges in complete freedom, meeting the majesty of the Paganella and the spectacular peaks of the Adamello-Brenta group, whose rocky profiles frame the sunset.',
    'Looking out over this natural amphitheatre is not only a beauty to contemplate: it defines the very life of our vineyards. From this privileged position the estate constantly catches the sunlight and benefits from the air currents rising up the valley, creating a lively, well-ventilated microclimate. Working here means tending every row immersed in a grand setting, where the greatness of the mountains and the strength of the river are directly reflected in the character of our wines.',
  ],
  mappa: {
    alt: 'Relief map of the land between the Adige Valley and the Val di Cembra: Maso Sette Fontane sits above San Michele all’Adige, north of Giovo; to the west the Paganella and the Brenta Dolomites, to the south Trento',
    istruzioni: 'Map of the area: drag it, or move it with the arrow keys',
    invito: 'Drag to explore',
    crediti: '© OpenStreetMap · Credits',
    licenza: '(ODbL licence)',
    attribuzione:
      'Relief: Copernicus EU-DEM data, funded by the European Union · Rivers and places © OpenStreetMap contributors',
    nomi: { brenta: 'Brenta Dolomites' },
    label: 'Cembra Valley',
    sublabel: 'Giovo — Trentino, Italy',
    cta: 'Open in Google Maps',
  },
  news: {
    eyebrow: 'the place',
    titolo: 'Our terroir',
    paragrafi: [
      'Maso Sette Fontane has its roots in the heart of the Val di Cembra, in Giovo, where viticulture has always been a heroic art carved out of terraces and steep slopes. The microclimate does the rest: excellent exposure and wide temperature swings between day and night, thanks to alpine currents and the Ora del Garda breeze.',
      'Yet the true identity of our wines comes from a twofold richness in the soil. Most of the estate lies on exceptional limestone soils reclaimed from former white gravel quarries: poor, free-draining and full of stones, they give the wines a straight-lined elegance and an extraordinary acidic tension.',
      'The exception is the Müller Thurgau area, on richer, more structured soils of porphyritic origin, where the volcanic rock brings deep minerality, savouriness and intensely expressive aromas. Worked almost entirely by hand, the two souls of the land become wines of marked personality, freshness and longevity.',
    ],
    image: { alt: 'Terraced vineyards on the steep slopes of Giovo' },
  },
}

export const comingSoon = {
  title: 'Something is still resting in the cellar',
  text: 'The next Sette Fontane wine will arrive with its own harvest.',
  segreto: '3 is too many, definitely too many, 3 is absurd',
}

export const footer = {
  heading: 'Contact',
  seguici: 'Follow us',
  note: [
    '© 2026 Sette Fontane — All rights reserved',
    'VAT no. IT02666160227',
    'Drink responsibly',
  ],
}
