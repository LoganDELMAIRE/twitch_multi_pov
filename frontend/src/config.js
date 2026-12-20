const isDev = process.env.NODE_ENV === 'development';
const API_BASE_URL = isDev ? 'https://localhost:3001' : '';

export const TWITCH_CLIENT_ID = process.env.REACT_APP_TWITCH_CLIENT_ID;
export const TWITCH_REDIRECT_URI = 'https://twitchmultipov.logandelmairedev.com';
export const API_URL = API_BASE_URL;
export const TWITCH_API_PROXY = process.env.REACT_APP_API_URL || 'https://api-twitchmultipov.logandelmairedev.com';
