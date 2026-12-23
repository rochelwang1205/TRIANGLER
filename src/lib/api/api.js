import { serverApi } from './serverApi';
import { staticApi } from './staticApi';

const API_MODE = import.meta.env.VITE_API_MODE ?? (import.meta.env.PROD ? 'static' : 'static');

export const IS_STATIC = API_MODE !== 'server';

export const api = IS_STATIC ? staticApi : serverApi;
