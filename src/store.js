import { Store } from './storage.js';
import { config } from './config.js';

export const store = new Store(config.dataFile);
