// Free plain-colour backgrounds for the study room. Everyone gets all of them.
export interface RoomColour { id: string; name: string; hex: string; dark?: boolean }
export const ROOM_COLOURS: RoomColour[] = [
  { id: 'white', name: 'White', hex: '#FAFAFA' },
  { id: 'black', name: 'Black', hex: '#18181A', dark: true },
  { id: 'blush', name: 'Blush', hex: '#F9E2E7' },
  { id: 'peach', name: 'Peach', hex: '#FCE7D6' },
  { id: 'butter', name: 'Butter', hex: '#FBF3D0' },
  { id: 'mint', name: 'Mint', hex: '#E0F2E7' },
  { id: 'sky', name: 'Sky', hex: '#DFECF9' },
  { id: 'lavender', name: 'Lavender', hex: '#EAE3F8' },
];
export const colourOf = (id: string) => ROOM_COLOURS.find(c => c.id === id) ?? ROOM_COLOURS[0];
