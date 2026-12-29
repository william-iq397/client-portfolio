import heroSceneImg from '../../assets/images/emergence_hero_scene_1798538246428.jpg';
import rugArchitectImg from '../../assets/images/emergence_rug_architect_1798538247328.jpg';
import rugCollectorImg from '../../assets/images/emergence_rug_collector_1798538250202.jpg';
import shopScarfImg from '../../assets/images/emergence_shop_scarf_1798538248708.jpg';
import armySketchbookImg from '../../assets/images/emergence_army_sketchbook_1798538249450.jpg';
import digitalPlateImg from '../../assets/images/emergence_digital_plate_1798538249227.jpg';

export const EMERGENCE_MEDIA = {
  heroScene: heroSceneImg,
  rugArchitect: rugArchitectImg,
  rugCollector: rugCollectorImg,
  shopScarf: shopScarfImg,
  armySketchbook: armySketchbookImg,
  digitalPlate: digitalPlateImg,
} as const;

export interface EmergencePageRoute {
  pageNum: number;
  id: string;
  path: string;
  title: string;
  shortLabel: string;
}

export const EMERGENCE_PAGES: EmergencePageRoute[] = [
  { pageNum: 1, id: 'home', path: '/', title: 'Emergence', shortLabel: 'Home' },
  { pageNum: 2, id: 'story', path: '/story', title: 'Story', shortLabel: 'story' },
  { pageNum: 3, id: 'rug', path: '/rug', title: 'Emergence Rug', shortLabel: 'rug' },
  { pageNum: 4, id: 'shop', path: '/shop', title: 'Shop', shortLabel: 'shop' },
  { pageNum: 5, id: 'about', path: '/about', title: 'About', shortLabel: 'about' },
  { pageNum: 6, id: 'projects', path: '/projects', title: 'Projects', shortLabel: 'projects' },
  { pageNum: 7, id: 'army-books', path: '/army-books', title: 'Army Books', shortLabel: 'army books' },
  { pageNum: 8, id: 'stories', path: '/stories', title: 'Stories', shortLabel: 'stories' },
  { pageNum: 9, id: 'digital-art', path: '/digital-art', title: 'Digital Art', shortLabel: 'digital art' },
];

export const TOP_NAV_LINKS = [
  { label: 'story', path: '/story' },
  { label: 'projects', path: '/projects' },
  { label: 'shop', path: '/shop' },
  { label: 'about', path: '/about' },
];

export interface SlideFrame {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  objectPosition?: string;
  scale?: number;
  filter?: string;
}

export const STORY_PARAGRAPHS: string[] = [
  'There is a moment when you reach the limit.',
  'You have lived your life seeing the world as it is, as it was meant to be. You are used to its shape, its rules, the way it moves, how its elements fit together — until one quiet detail catches your eye.',
  'You stare at it. Everything else disappears.',
  'That detail could be anything: a flicker in the window, an imperfect shadow, a movement of the wind that is too precise to be random. You do not just see it — you slip inside it.',
  'And then the transition happens.',
  'You feel your consciousness stretch into a thin thread and slip through that narrow passage. You do not understand how it is possible, yet suddenly you are no longer standing where you began.',
  'The capsule is not just a machine. It absorbs you, adapts you, dissolves the boundaries between you and the space around you. You do not feel your body, only motion and geometry.',
  'You lose track of time. And then… you are in Emergence.',
  'You stand on SM401, the crossroads station between dimensions. And at this moment, you remember.',
  'Suddenly, everything that seemed like a forgotten, distant life "before" flares up in your mind. You were there for a reason. That keyhole moment when everything narrowed into a single point was a signal. The world of Emergence had been waiting for you.',
  'Here is where most journeys begin, and where many return to trade what they have found, share their discoveries, or reunite with fellow seekers. Narrow alleyways open onto courtyards tiled in eight-pointed stars.',
  'You walk forward and meet Katarri Funtskoff, the collector of the impossible. He does not collect objects — he collects the essence of things, sealed behind geometric arches.',
  'But you do not linger. Your path leads you further.',
  'You hear stories of The House of the Old Architect, hidden on the distant planet KR 300K. There, in solitude, lives a builder who raises not mere structures, but entire states of perception.',
  'And then there is The Guardian of the Key and the Door. No one speaks of him, yet everyone knows. At some point, everyone stands before the threshold where hesitation dissolves into passage.',
  'In Emergence, no one speaks directly, yet a quieter force hums through the patterns — The Creators of Stars, who belong to no civilization and exist purely between forms.',
  'You keep walking, feeling the reality of this world seep into you. And suddenly, you realize you can no longer distinguish the game from life.',
  'You entered Emergence without knowing that you were never merely a visitor. You are part of the weave. You shape it just as it shapes you.',
  'In the end, you understand that Emergence is not just another world. Emergence is a way of seeing reality.',
];

export interface TapestryItem {
  id: string;
  title: string;
  description: string;
  date: string;
  materials: string;
  dimensions: string;
  image: string;
  objectPosition?: string;
  scale?: number;
}

export const TAPESTRY_COLLECTION: TapestryItem[] = [
  {
    id: 'house-architect',
    title: 'The House of the Old Architect',
    description:
      'Hidden on the distant planet KR 300K, the Old Architect builds not walls or rooms, but shifting states of consciousness stacked over a checkered star horizon.',
    date: '2024',
    materials: 'tapestry / acrylic / mechanical knit',
    dimensions: '130 × 160 cm',
    image: EMERGENCE_MEDIA.rugArchitect,
    objectPosition: '50% 42%',
    scale: 1,
  },
  {
    id: 'portrait-collector',
    title: 'Portrait of the Collector',
    description:
      'Katarri Funtskoff transforms collecting into a silent liturgy. Behind arched portals, keys and polyhedra float around a figure who gathers the unseen essence of objects.',
    date: '2024',
    materials: 'tapestry / acrylic / mechanical knit',
    dimensions: '130 × 160 cm',
    image: EMERGENCE_MEDIA.rugCollector,
    objectPosition: '50% 46%',
    scale: 1,
  },
  {
    id: 'sm401-station',
    title: 'Lane SM401 Space Station',
    description:
      'Everyone who passes through Emergence remembers this alley. The station hums between cycles, where seekers pause beneath orbiting astrolabe rings before choosing their next door.',
    date: '2024',
    materials: 'tapestry / acrylic / mechanical knit',
    dimensions: '130 × 400 cm',
    image: EMERGENCE_MEDIA.rugArchitect,
    objectPosition: '36% 24%',
    scale: 1.32,
  },
  {
    id: 'guardian-door',
    title: 'The Guardian of the Door and Key',
    description:
      'At some point in every journey, you encounter the Guardian. It happens precisely when an obstacle stops looking like a wall and begins looking like an invitation.',
    date: '2024',
    materials: 'tapestry / acrylic / mechanical knit',
    dimensions: '130 × 160 cm',
    image: EMERGENCE_MEDIA.rugCollector,
    objectPosition: '50% 35%',
    scale: 1.28,
  },
  {
    id: 'mrmca-4',
    title: 'The Transformation of Thought into Matter — The MRMCA 4 Mechanism',
    description:
      'A rare instrument sought across stations: the MRMCA 4 translates quiet inner geometry into tangible woven matter, balanced delicately between precision and myth.',
    date: '2024',
    materials: 'tapestry / acrylic / mechanical knit',
    dimensions: '130 × 160 cm',
    image: EMERGENCE_MEDIA.digitalPlate,
    objectPosition: '50% 50%',
    scale: 1.05,
  },
  {
    id: 'first-drawing',
    title: 'All Thoughts Lead to the First Drawing',
    description:
      'Collector Katarri once opened a single quiet room holding every journey back to its origin — a pocket page filled with trembling lines before form acquired certainty.',
    date: '2024',
    materials: 'tapestry / acrylic / mechanical knit',
    dimensions: '130 × 130 cm',
    image: EMERGENCE_MEDIA.armySketchbook,
    objectPosition: '50% 48%',
    scale: 1.1,
  },
  {
    id: 'six-seconds',
    title: 'The Unforgettable Feeling When There Are 6 Seconds Left',
    description:
      'A study of suspended stillness inside the final breath of a threshold crossing, knitted in alternating charcoal and pale ash threads.',
    date: '2024',
    materials: 'tapestry / acrylic / mechanical knit',
    dimensions: '130 × 160 cm',
    image: EMERGENCE_MEDIA.heroScene,
    objectPosition: '50% 55%',
    scale: 1.18,
  },
];

export interface ShopEdition {
  id: string;
  title: string;
  subtitle: string;
  status: string;
  priceNote: string;
  description: string;
  details: string[];
  slides: SlideFrame[];
}

export const SHOP_EDITIONS: ShopEdition[] = [
  {
    id: 'emergence-scarf',
    title: 'Emergence × Berq Studio Scarf',
    subtitle: 'Double-sided mechanical jacquard knit',
    status: 'Limited edition',
    priceNote: 'Available upon inquiry',
    description:
      'A collaboration inspired by cosmic journeys and woven geometry. Knitted in high-contrast monochrome threads displaying star-lattice friezes and hanging celestial starbursts across both faces.',
    details: [
      'Material: 100% soft acrylic knit',
      'Fit: Relaxed oversized wrap',
      'Design: Reversible front and back weave',
      'Origin: Knitted in small batches',
    ],
    slides: [
      { id: 'sc-1', src: EMERGENCE_MEDIA.shopScarf, alt: 'Jacquard knit scarf draped on gallery plinth', objectPosition: '50% 50%', scale: 1 },
      { id: 'sc-2', src: EMERGENCE_MEDIA.shopScarf, alt: 'Close detail of star lattice knit edge', objectPosition: '28% 58%', scale: 1.48 },
      { id: 'sc-3', src: EMERGENCE_MEDIA.shopScarf, alt: 'Close detail of woven fringe and stippled bands', objectPosition: '70% 66%', scale: 1.55 },
      { id: 'sc-4', src: EMERGENCE_MEDIA.rugCollector, alt: 'Matching lattice pattern study', objectPosition: '50% 16%', scale: 1.5 },
      { id: 'sc-5', src: EMERGENCE_MEDIA.heroScene, alt: 'Original engraving motif reference', objectPosition: '50% 90%', scale: 1.65 },
    ],
  },
  {
    id: 'architect-edition',
    title: 'The Old Architect Throw',
    subtitle: 'Woven collector tapestry edition',
    status: 'Currently in production',
    priceNote: 'Pre-order inquiry',
    description:
      'Translating our monumental exhibition piece into a tactile domestic tapestry finished with raw monochrome cotton fringe along both horizontal edges.',
    details: [
      'Material: 100% acrylic mechanical knit',
      'Dimensions: 130 × 160 cm',
      'Finish: Inner woven cotton edition label',
      'Production: Numbered studio run',
    ],
    slides: [
      { id: 'ar-1', src: EMERGENCE_MEDIA.rugArchitect, alt: 'The Old Architect tapestry hanging in gallery', objectPosition: '50% 44%', scale: 1 },
      { id: 'ar-2', src: EMERGENCE_MEDIA.rugArchitect, alt: 'Detail of impossible staircase and tower', objectPosition: '54% 48%', scale: 1.55 },
      { id: 'ar-3', src: EMERGENCE_MEDIA.rugArchitect, alt: 'Detail of orbiting astrolabe rings', objectPosition: '36% 24%', scale: 1.62 },
      { id: 'ar-4', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Framed archival print study', objectPosition: '50% 50%', scale: 1.2 },
    ],
  },
  {
    id: 'collector-edition',
    title: 'Portrait of the Collector Tapestry',
    subtitle: 'Signed exhibition wall piece',
    status: 'Available upon inquiry',
    priceNote: 'Edition of 12',
    description:
      'A densely woven narrative portrait depicting Katarri Funtskoff among floating keys and Gothic-Moorish star portals, knitted in stark charcoal and raw ivory.',
    details: [
      'Material: Heavyweight jacquard acrylic knit',
      'Dimensions: 130 × 160 cm',
      'Hanging: Rod pocket with braided fringe',
      'Care: Dry clean or gentle steam',
    ],
    slides: [
      { id: 'co-1', src: EMERGENCE_MEDIA.rugCollector, alt: 'Portrait of the Collector hanging tapestry', objectPosition: '50% 48%', scale: 1 },
      { id: 'co-2', src: EMERGENCE_MEDIA.rugCollector, alt: 'Detail of hooded figure and staff', objectPosition: '52% 45%', scale: 1.58 },
      { id: 'co-3', src: EMERGENCE_MEDIA.rugCollector, alt: 'Detail of ornate hanging keys and arch', objectPosition: '32% 28%', scale: 1.65 },
      { id: 'co-4', src: EMERGENCE_MEDIA.rugCollector, alt: 'Detail of woven geometric fringe', objectPosition: '52% 88%', scale: 1.5 },
    ],
  },
];

export const PROJECTS_INDEX = [
  {
    id: 'rug',
    title: 'emergence rug',
    year: '2024',
    medium: 'Mechanical knit tapestries',
    path: '/rug',
    preview: EMERGENCE_MEDIA.rugArchitect,
  },
  {
    id: 'nomen',
    title: 'NOMEN device',
    year: '2025',
    medium: 'Interactive schematic study',
    path: '/digital-art',
    preview: EMERGENCE_MEDIA.digitalPlate,
  },
  {
    id: 'army-books',
    title: 'army books',
    year: '2018–2020',
    medium: 'Seven pocket field sketchbooks',
    path: '/army-books',
    preview: EMERGENCE_MEDIA.armySketchbook,
  },
  {
    id: 'stories',
    title: 'stories',
    year: '2022–2025',
    medium: 'Illustrated narrative cycles',
    path: '/stories',
    preview: EMERGENCE_MEDIA.heroScene,
  },
  {
    id: 'digital-art',
    title: 'digital art',
    year: '2021–2025',
    medium: 'Stippled archival plates',
    path: '/digital-art',
    preview: EMERGENCE_MEDIA.rugCollector,
  },
];

export const ARMY_BOOKS_ESSAY: string[] = [
  'This collection is made up of seven pocket sketchbooks filled between 2018 and 2020, during quiet shifts far from any studio table.',
  'At some point, sleep and waking began to blur from exhaustion, isolation, and long nights on watch. The imaginary world became easier to enter than the concrete one right in front of me.',
  'Each of the seven books became a chapter. Looking at them now, they feel as though they were drawn by someone else. I do not always understand where every stair or machine leads, yet every corridor feels remembered.',
  'These books stayed in a coat pocket through mud, rain, and dusk. I never drew at a desk. The sketchbook rested on a knee, balanced between reality and invention.',
];

export const ARMY_BOOKS_SLIDES: SlideFrame[] = [
  { id: 'ab-1', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Open pocket sketchbook spread', caption: 'Fourth Book — Full spread, ink on aged pocket stock', objectPosition: '50% 50%', scale: 1 },
  { id: 'ab-2', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Left page labyrinth staircase drawing', caption: 'Left folio — Ascending chambers and hooded figure', objectPosition: '28% 45%', scale: 1.58 },
  { id: 'ab-3', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Right page stippled clouds and diagrams', caption: 'Right folio — Stippled clouds and mechanical constellation', objectPosition: '72% 44%', scale: 1.58 },
  { id: 'ab-4', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Lower corner architectural ruins detail', caption: 'Marginalia — Lower foundation chambers', objectPosition: '32% 76%', scale: 1.72 },
  { id: 'ab-5', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Celestial map detail', caption: 'Detail — Night watch sky diagram', objectPosition: '68% 24%', scale: 1.72 },
];

export interface StoryChapter {
  id: string;
  title: string;
  subtitle: string;
  slides: SlideFrame[];
}

export const ILLUSTRATED_STORIES: StoryChapter[] = [
  {
    id: 'chapter-1',
    title: 'I. The Two Guardians of the Arch',
    subtitle: 'Threshold ceremony at Station SM401',
    slides: [
      { id: 's1-1', src: EMERGENCE_MEDIA.heroScene, alt: 'Symmetrical archway with seated figures', caption: 'Plate I — The Archway', objectPosition: '50% 50%', scale: 1 },
      { id: 's1-2', src: EMERGENCE_MEDIA.heroScene, alt: 'Left hooded figure holding dark sphere', caption: 'Plate II — Keeper of the West Sphere', objectPosition: '18% 58%', scale: 1.65 },
      { id: 's1-3', src: EMERGENCE_MEDIA.heroScene, alt: 'Floating geometric bowl inside arch', caption: 'Plate III — Vessel of Suspension', objectPosition: '50% 62%', scale: 1.72 },
      { id: 's1-4', src: EMERGENCE_MEDIA.heroScene, alt: 'Right conical hooded figure', caption: 'Plate IV — Keeper of the East Sphere', objectPosition: '82% 58%', scale: 1.65 },
      { id: 's1-5', src: EMERGENCE_MEDIA.heroScene, alt: 'Hanging ringed planet and starbursts', caption: 'Plate V — The Suspended Skies', objectPosition: '80% 24%', scale: 1.65 },
    ],
  },
  {
    id: 'chapter-2',
    title: 'II. Notes from KR 300K',
    subtitle: 'The solitude of the Old Architect',
    slides: [
      { id: 's2-1', src: EMERGENCE_MEDIA.rugArchitect, alt: 'The Old Architect tapestry', caption: 'Plate I — Elevation of the Cliff', objectPosition: '50% 45%', scale: 1 },
      { id: 's2-2', src: EMERGENCE_MEDIA.rugArchitect, alt: 'Orbiting rings above tower', caption: 'Plate II — Orbital Survey', objectPosition: '42% 24%', scale: 1.6 },
      { id: 's2-3', src: EMERGENCE_MEDIA.rugArchitect, alt: 'Checkered cliff foundation', caption: 'Plate III — Star-Tile Plateau', objectPosition: '44% 72%', scale: 1.55 },
      { id: 's2-4', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Preliminary field sketches', caption: 'Plate IV — Early Field Notes', objectPosition: '32% 40%', scale: 1.45 },
    ],
  },
  {
    id: 'chapter-3',
    title: 'III. Katarri’s Vault',
    subtitle: 'Inventory of keys and forgotten rooms',
    slides: [
      { id: 's3-1', src: EMERGENCE_MEDIA.rugCollector, alt: 'Collector standing beneath Gothic arches', caption: 'Plate I — The Vault Entrance', objectPosition: '50% 46%', scale: 1 },
      { id: 's3-2', src: EMERGENCE_MEDIA.rugCollector, alt: 'Floating brass-like keys', caption: 'Plate II — Keys Without Locks', objectPosition: '32% 28%', scale: 1.7 },
      { id: 's3-3', src: EMERGENCE_MEDIA.rugCollector, alt: 'Stairway under starlit arch', caption: 'Plate III — Night Passage', objectPosition: '70% 42%', scale: 1.65 },
      { id: 's3-4', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Astrolabe lock mechanism', caption: 'Plate IV — The Circular Lock', objectPosition: '50% 50%', scale: 1.35 },
    ],
  },
  {
    id: 'chapter-4',
    title: 'IV. The MRMCA 4 Sequence',
    subtitle: 'Diagrams of thought settling into matter',
    slides: [
      { id: 's4-1', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Framed astrolabe portal engraving', caption: 'Plate I — Full Mechanism', objectPosition: '50% 50%', scale: 1 },
      { id: 's4-2', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Inner concentric eye of the portal', caption: 'Plate II — Central Aperture', objectPosition: '50% 47%', scale: 1.8 },
      { id: 's4-3', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Horizon of star tiles and pendulums', caption: 'Plate III — Pendulum Balance', objectPosition: '50% 72%', scale: 1.65 },
      { id: 's4-4', src: EMERGENCE_MEDIA.shopScarf, alt: 'Woven textile echo', caption: 'Plate IV — Translated Into Thread', objectPosition: '48% 54%', scale: 1.3 },
    ],
  },
];

export interface DigitalPlateSeries {
  id: string;
  title: string;
  year: string;
  medium: string;
  slides: SlideFrame[];
}

export const DIGITAL_ART_SERIES: DigitalPlateSeries[] = [
  {
    id: 'da-1',
    title: 'Astrolabe Portal Study (MRMCA 4)',
    year: '2025',
    medium: 'Digital ink stipple · Archival giclée',
    slides: [
      { id: 'da1-1', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Framed cosmic portal engraving', objectPosition: '50% 50%', scale: 1 },
      { id: 'da1-2', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Center concentric ring detail', objectPosition: '50% 48%', scale: 1.72 },
      { id: 'da1-3', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Starburst rays and floating icosahedra', objectPosition: '36% 36%', scale: 1.68 },
      { id: 'da1-4', src: EMERGENCE_MEDIA.digitalPlate, alt: 'Lower hanging pendulum detail', objectPosition: '50% 72%', scale: 1.68 },
    ],
  },
  {
    id: 'da-2',
    title: 'Dialogue Beneath the Star Arch',
    year: '2024',
    medium: 'Stippled monochrome composition',
    slides: [
      { id: 'da2-1', src: EMERGENCE_MEDIA.heroScene, alt: 'Full star arch composition', objectPosition: '50% 50%', scale: 1 },
      { id: 'da2-2', src: EMERGENCE_MEDIA.heroScene, alt: 'Lattice spandrel detail', objectPosition: '50% 18%', scale: 1.62 },
      { id: 'da2-3', src: EMERGENCE_MEDIA.heroScene, alt: 'Levitating geometric shapes above bowl', objectPosition: '50% 60%', scale: 1.75 },
      { id: 'da2-4', src: EMERGENCE_MEDIA.heroScene, alt: 'Left celestial pendulum sky', objectPosition: '16% 24%', scale: 1.62 },
      { id: 'da2-5', src: EMERGENCE_MEDIA.heroScene, alt: 'Bottom star tile dado border', objectPosition: '50% 92%', scale: 1.75 },
    ],
  },
  {
    id: 'da-3',
    title: 'Field Transmission — Fourth Book',
    year: '2020–2024',
    medium: 'Digitized pocket ink drawings',
    slides: [
      { id: 'da3-1', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Digitized sketchbook pages', objectPosition: '50% 50%', scale: 1 },
      { id: 'da3-2', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Close view of stair chamber ink lines', objectPosition: '28% 36%', scale: 1.65 },
      { id: 'da3-3', src: EMERGENCE_MEDIA.armySketchbook, alt: 'Close view of stippled cloud machine', objectPosition: '68% 46%', scale: 1.65 },
    ],
  },
  {
    id: 'da-4',
    title: 'Textile Lattice Proofs',
    year: '2024',
    medium: 'Pre-loom weave simulations',
    slides: [
      { id: 'da4-1', src: EMERGENCE_MEDIA.rugCollector, alt: 'Collector tapestry lattice proof', objectPosition: '50% 50%', scale: 1 },
      { id: 'da4-2', src: EMERGENCE_MEDIA.rugArchitect, alt: 'Architect tapestry lattice proof', objectPosition: '50% 50%', scale: 1 },
      { id: 'da4-3', src: EMERGENCE_MEDIA.shopScarf, alt: 'Scarf knit proof on plinth', objectPosition: '50% 50%', scale: 1 },
    ],
  },
];
