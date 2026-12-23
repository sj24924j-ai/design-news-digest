// 店の配置と商品の並びを、store.py が読む layout.json に書き出す
import { writeFileSync } from 'node:fs';
import { BOXES, SHELF_X, SPOTS, TILLS } from '../../public/gmen/core.js';
import { DECKS, GOODS, WALL_DECKS, stock } from '../../public/gmen/stock.js';

writeFileSync(new URL('layout.json', import.meta.url), JSON.stringify({ boxes: BOXES, spots: SPOTS, shelfX: SHELF_X, tills: TILLS, decks: DECKS, wallDecks: WALL_DECKS, stock: stock(), goods: GOODS }));
