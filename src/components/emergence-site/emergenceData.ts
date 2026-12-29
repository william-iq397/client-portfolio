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
