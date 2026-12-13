export type ProductCategory = 'sweet' | 'savory' | 'citrus';

export interface JarVariant {
  weight: string;
  price: number;
  servings: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  italianSubtitle: string;
  tagline: string;
  taglineIt: string;
  category: ProductCategory;
  categoryLabel: string;
  categoryLabelIt: string;
  origin: string;
  harvestWindow: string;
  fruitRatio: string;
  description: string;
  descriptionIt: string;
  ingredients: string;
  pairings: string[];
  accentHex: string;
  jarBodyColor: string;
  jarSecondaryColor: string;
  jarSeedStyle: 'strawberry' | 'pistachio' | 'mulberry' | 'onion' | 'citrus' | 'fig';
  labelStyle: 'crimson' | 'botanical' | 'midnight' | 'terracotta' | 'sienna' | 'ivory';
  labelBgHex: string;
  labelBandHex?: string;
  labelTextHex: string;
  variants: JarVariant[];
  basePrice: number;
}

export const PRODUCTS: Product[] = [
  {
    id: 'fragole',
    slug: 'fragole',
    title: 'FRAGOLE',
    italianSubtitle: 'CONFETTURA EXTRA DI',
    tagline: 'Wild Highland Strawberries',
    taglineIt: 'Fragole di Bosco Biologiche',
    category: 'sweet',
    categoryLabel: 'Sweet Preserve',
    categoryLabelIt: 'Confettura Extra',
    origin: 'Piedmont & Emilia Foothills',
    harvestWindow: 'Late May — Early July',
    fruitRatio: '88g fruit per 100g',
    description:
      'Sun-ripened highland strawberries folded gently in small open copper pans with raw cane sugar and fresh lemon zest. Whole glossy fruit suspended in a bright ruby glaze.',
    descriptionIt:
      'Fragole di bosco maturate al sole, cotte lentamente in pentole di rame aperte con zucchero di canna grezzo e scorza di limone fresco.',
    ingredients: 'Wild strawberries (88%), organic cane sugar, fresh Sicilian lemon juice.',
    pairings: [
      'Warm brioche & cultured butter',
      'Aged Pecorino Toscano',
      'Vanilla panna cotta',
    ],
    accentHex: '#9E1B24',
    jarBodyColor: '#720C14',
    jarSecondaryColor: '#B81D29',
    jarSeedStyle: 'strawberry',
    labelStyle: 'crimson',
    labelBgHex: '#8C141D',
    labelTextHex: '#F9F4EC',
    variants: [
      { weight: '210g', price: 9.5, servings: '8–10 tastings' },
      { weight: '300g', price: 12.5, servings: '12–15 tastings' },
      { weight: '540g', price: 19.0, servings: '22–26 tastings' },
    ],
    basePrice: 12.5,
  },
  {
    id: 'smeralda',
    slug: 'smeralda',
    title: 'SMERALDA',
    italianSubtitle: 'CONSERVA ARTIGIANALE',
    tagline: 'Green Olive, Basil & Pistachio',
    taglineIt: 'Olive Verdi, Basilico & Pistacchio',
    category: 'savory',
    categoryLabel: 'Savory Reserve',
    categoryLabelIt: 'Conserva Salata',
    origin: 'Bronte & Riviera Ligure',
    harvestWindow: 'July — September',
    fruitRatio: '82% estate botanicals',
    description:
      'A luminous emerald conserve blending sweet green Nocellara olives, cold-pressed Ligurian basil, and toasted Sicilian pistachio crushed slowly with extra-virgin olive oil.',
    descriptionIt:
      'Una conserva color smeraldo che unisce olive Nocellara dolci, basilico ligure e pistacchio tostato lavorati a freddo con olio extravergine.',
    ingredients:
      'Nocellara green olives (48%), extra-virgin olive oil, sweet basil, Bronte pistachios, sea salt, white wine vinegar.',
    pairings: [
      'Charred country sourdough & burrata',
      'Grilled sea bass or roasted fennel',
      'Artisanal fresh tagliolini',
    ],
    accentHex: '#63761E',
    jarBodyColor: '#5B6E18',
    jarSecondaryColor: '#8CA332',
    jarSeedStyle: 'pistachio',
    labelStyle: 'botanical',
    labelBgHex: '#F4F0E6',
    labelBandHex: '#354212',
    labelTextHex: '#202612',
    variants: [
      { weight: '210g', price: 11.0, servings: '8–10 tastings' },
      { weight: '300g', price: 14.5, servings: '12–15 tastings' },
      { weight: '540g', price: 22.0, servings: '22–26 tastings' },
    ],
    basePrice: 14.5,
  },
  {
    id: 'gelsi-neri',
    slug: 'gelsi-neri',
    title: 'GELSI NERI',
    italianSubtitle: 'CONFETTURA EXTRA DI',
    tagline: 'Etna Black Mulberries',
    taglineIt: 'Gelsi Neri dell’Etna',
    category: 'sweet',
    categoryLabel: 'Sweet Preserve',
    categoryLabelIt: 'Confettura Extra',
    origin: 'Volcanic Slopes of Mount Etna',
    harvestWindow: 'June — July',
    fruitRatio: '90g fruit per 100g',
    description:
      'Picked by hand before dawn along volcanic terraces, black mulberries bring an inky depth, floral aromatics, and delicate mineral finish rarely found outside Sicily.',
    descriptionIt:
      'Raccolti a mano prima dell’alba sulle terrazze vulcaniche dell’Etna, i gelsi neri offrono profondità aromatica e note floreali uniche.',
    ingredients: 'Etna black mulberries (90%), raw cane sugar, lemon juice.',
    pairings: [
      'Baked sheep-milk ricotta tart',
      'Duck breast glaze',
      'Greek yogurt & toasted almonds',
    ],
    accentHex: '#1D2747',
    jarBodyColor: '#0E1326',
    jarSecondaryColor: '#2A335C',
    jarSeedStyle: 'mulberry',
    labelStyle: 'midnight',
    labelBgHex: '#10182E',
    labelTextHex: '#F7F3EA',
    variants: [
      { weight: '210g', price: 10.5, servings: '8–10 tastings' },
      { weight: '300g', price: 13.5, servings: '12–15 tastings' },
      { weight: '540g', price: 20.5, servings: '22–26 tastings' },
    ],
    basePrice: 13.5,
  },
  {
    id: 'cipolla-in-agrodolce',
    slug: 'cipolla-in-agrodolce',
    title: 'Cipolla in Agrodolce',
    italianSubtitle: 'CONSERVA SALATA',
    tagline: 'Sweet & Sour Tropea Onions',
    taglineIt: 'Cipolla Rossa di Tropea Caramellata',
    category: 'savory',
    categoryLabel: 'Savory Reserve',
    categoryLabelIt: 'Conserva Salata',
    origin: 'Calabria & Modena Vinegar Cellars',
    harvestWindow: 'August — October',
    fruitRatio: '78% caramelized Tropea onion',
    description:
      'Slow-braised Tropea red onions reduced in aged Modena balsamic must and chestnut honey until silky amber—crafted to crown aged cheeses and roasted meats.',
    descriptionIt:
      'Cipolle rosse di Tropea stufate lentamente con mosto cotto di Modena e miele di castagno fino a ottenere una consistenza ambrata e setosa.',
    ingredients:
      'Tropea IGP red onions (78%), aged balsamic vinegar of Modena, chestnut honey, brown cane sugar, thyme, sea salt.',
    pairings: [
      '36-month Parmigiano Reggiano shards',
      'Seared pork tenderloin or bollito',
      'Savory taleggio crostini',
    ],
    accentHex: '#C66643',
    jarBodyColor: '#8B421A',
    jarSecondaryColor: '#CA7D34',
    jarSeedStyle: 'onion',
    labelStyle: 'terracotta',
    labelBgHex: '#F7F1E8',
    labelBandHex: '#D77D60',
    labelTextHex: '#231915',
    variants: [
      { weight: '210g', price: 9.0, servings: '8–10 tastings' },
      { weight: '300g', price: 11.5, servings: '12–15 tastings' },
      { weight: '540g', price: 18.0, servings: '22–26 tastings' },
    ],
    basePrice: 11.5,
  },
  {
    id: 'marmellata',
    slug: 'marmellata',
    title: 'MARMELLATA',
    italianSubtitle: 'DI ARANCE ROSSE',
    tagline: 'Sicilian Blood Orange & Peel',
    taglineIt: 'Arance Rosse di Sicilia',
    category: 'citrus',
    categoryLabel: 'Citrus Marmalade',
    categoryLabelIt: 'Marmellata di Agrumi',
    origin: 'Catania Plain, Sicily',
    harvestWindow: 'January — March',
    fruitRatio: '75g whole citrus per 100g',
    description:
      'Tarocco and Sanguinello blood oranges sliced paper-thin with their aromatic zest, macerated overnight and simmered for a bittersweet marmalade of vivid amber brilliance.',
    descriptionIt:
      'Arance rosse Tarocco e Sanguinello tagliate sottili con la loro scorza aromatica, macerate una notte per un equilibrio agrodolce perfetto.',
    ingredients: 'Whole Sicilian blood oranges with peel (75%), cane sugar, spring water.',
    pairings: [
      'Toasted country bread & salted butter',
      'Dark 70% chocolate ganache',
      'Morning espresso & almond biscotti',
    ],
    accentHex: '#C45328',
    jarBodyColor: '#9D3B16',
    jarSecondaryColor: '#D66B2B',
    jarSeedStyle: 'citrus',
    labelStyle: 'sienna',
    labelBgHex: '#F5EFE5',
    labelBandHex: '#B84B27',
    labelTextHex: '#231915',
    variants: [
      { weight: '210g', price: 8.5, servings: '8–10 tastings' },
      { weight: '300g', price: 11.0, servings: '12–15 tastings' },
      { weight: '540g', price: 17.5, servings: '22–26 tastings' },
    ],
    basePrice: 11.0,
  },
  {
    id: 'fichi-neri',
    slug: 'fichi-neri',
    title: 'FICHI NERI',
    italianSubtitle: 'CONFETTURA EXTRA DI',
    tagline: 'Black Figs & Crushed Walnuts',
    taglineIt: 'Fichi Neri & Noci di Sorrento',
    category: 'sweet',
    categoryLabel: 'Sweet Preserve',
    categoryLabelIt: 'Confettura Extra',
    origin: 'Cilento & Campania Groves',
    harvestWindow: 'Late August — September',
    fruitRatio: '86g fruit per 100g',
    description:
      'Honeyed late-summer black figs folded with crisp Sorrento walnut halves and a whisper of wild thyme. Rich, jammy texture made for both cheese boards and breakfast tables.',
    descriptionIt:
      'Fichi neri di fine estate lavorati con noci di Sorrento croccanti e un tocco di timo selvatico. Ideale con formaggi stagionati.',
    ingredients: 'Cilento black figs (86%), cane sugar, Sorrento walnuts (4%), lemon juice, wild thyme.',
    pairings: [
      'Gorgonzola Dolce or aged Asiago',
      'Prosciutto crudo & warm focaccia',
      'Poached pears & mascarpone',
    ],
    accentHex: '#4A2B36',
    jarBodyColor: '#3B1E2A',
    jarSecondaryColor: '#6D3E4D',
    jarSeedStyle: 'fig',
    labelStyle: 'ivory',
    labelBgHex: '#F6F2EA',
    labelBandHex: '#2D2427',
    labelTextHex: '#1D181A',
    variants: [
      { weight: '210g', price: 10.0, servings: '8–10 tastings' },
      { weight: '300g', price: 13.0, servings: '12–15 tastings' },
      { weight: '540g', price: 19.5, servings: '22–26 tastings' },
    ],
    basePrice: 13.0,
  },
];

export const EDITORIAL_IMAGES = {
  orchardHarvest: '/src/assets/images/orchard_strawberries_harvest_1796887899460.jpg',
  copperKettle: '/src/assets/images/artisan_copper_kettle_1796887900271.jpg',
  tastingTable: '/src/assets/images/tasting_table_pairing_1796887902944.jpg',
  citrusGrove: '/src/assets/images/sicilian_citrus_grove_1796887900203.jpg',
  giftCoffret: '/src/assets/images/agrimela_gift_coffret_1796887902674.jpg',
} as const;
