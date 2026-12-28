// Every battlefield of the game, in the order of the menu.
import { desert } from './desert.js';
import { industrial } from './industrial.js';
import { arctic } from './arctic.js';
import { city } from './city.js';
import { volcanic } from './volcanic.js';
import { island } from './island.js';

export const MAPS = [desert, industrial, arctic, city, volcanic, island];
export const mapById = (id) => MAPS.find((m) => m.id === id) || desert;
