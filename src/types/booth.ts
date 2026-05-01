export interface Booth {
  id: string;
  hall: string;
  name: string;
  ip: string;
  club: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  px: number;
  py: number;
  pw: number;
  ph: number;
  prefix: string;
  letter: string;
  number: number;
}

export interface HallBBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface BoothData {
  phaseA: Booth[];
  phaseB: Booth[];
  halls: string[];
  mapSize: { width: number; height: number };
  hallBboxes: Record<string, HallBBox>;
}

export interface DisplayBooth {
  id: string;
  name: string;
  ip: string;
  club: string;
  isMissing: boolean;
  isFiltered: boolean;
}

export interface BoothGroup {
  key: string;
  label: string;
  booths: DisplayBooth[];
}
