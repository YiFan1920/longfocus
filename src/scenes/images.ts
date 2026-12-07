// Background pictures: the pre-rendered rooms (drawn under each scene's animation) and the picker thumbnails.
// They're separate image files, so they only download when a scene or picker needs them.
import libraryRoom from './img/library-room.png';
import tatamiRoom from './img/tatami-room.png';
import libraryThumb from './img/library-thumb.jpg';
import tatamiThumb from './img/tatami-thumb.jpg';
import busstopThumb from './img/busstop-thumb.jpg';

export const ROOMS: Record<string, string> = { library: libraryRoom, tatami: tatamiRoom };
export const THUMBS: Record<string, string> = { library: libraryThumb, tatami: tatamiThumb, busstop: busstopThumb };
