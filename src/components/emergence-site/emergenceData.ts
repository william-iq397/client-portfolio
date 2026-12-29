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
  { pageNum: 10, id: 'contact', path: '/contact', title: 'Contact', shortLabel: 'contact' },
  { pageNum: 5, id: 'about', path: '/about', title: 'About', shortLabel: 'about' },
  { pageNum: 6, id: 'projects', path: '/projects', title: 'Projects', shortLabel: 'projects' },
  { pageNum: 7, id: 'army-books', path: '/army-books', title: 'Army Books', shortLabel: 'army books' },
  { pageNum: 8, id: 'stories', path: '/stories', title: 'Stories', shortLabel: 'stories' },
  { pageNum: 9, id: 'digital-art', path: '/digital-art', title: 'Digital Art', shortLabel: 'digital art' },
];

export const TOP_NAV_LINKS = [
  { label: 'story', path: '/story' },
  { label: 'projects', path: '/projects' },
  { label: 'contact', path: '/contact' },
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
