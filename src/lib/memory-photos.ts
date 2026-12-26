export type MemoryCategory = 'Portraits' | 'Together' | 'The evening';
export type MemoryPhoto = { id: string; width: number; height: number; category: MemoryCategory; alt: string };
const details = [
  [1, 'Together', 'Two guests posing in front of the MUCOSA dinner backdrop'],
  [2, 'Portraits', 'A guest in a blue suit at the dinner backdrop'],
  [3, 'Portraits', 'A guest in a rose satin gown'],
  [4, 'The evening', 'MUCOSA Dinner 2026 event decor and floral arrangement'],
  [5, 'Together', 'Two guests in formal suits outside the venue'],
  [6, 'Together', 'Two guests in white and pale blue evening wear'],
  [7, 'Together', 'Two guests walking on the red carpet'],
  [8, 'Together', 'Three guests in suits posing outdoors'],
  [9, 'The evening', 'A smiling guest beside pink flowers at a dinner table'],
  [10, 'The evening', 'Two smiling guests seated at the banquet'],
  [11, 'The evening', 'Guests enjoying the programme at a dinner table'],
  [12, 'The evening', 'A speaker addressing the dinner guests'],
  [13, 'The evening', 'A group photograph on the banquet hall red carpet'],
  [14, 'Portraits', 'A smiling guest wearing a burgundy jacket'],
  [15, 'Portraits', 'A guest in a pale blue gown outside the venue'],
  [16, 'Portraits', 'A guest dressed in black and white formal wear'],
  [17, 'Portraits', 'A guest posing in a blazer and tie at the dinner backdrop'],
  [18, 'Portraits', 'A guest in a blue suit posing at the event'],
  [19, 'Portraits', 'A guest in an emerald gown at the event backdrop'],
  [20, 'Portraits', 'A guest wearing a brown suit at the dinner backdrop'],
  [21, 'The evening', 'Guests gathered together inside the banquet hall'],
  [22, 'Portraits', 'A guest in a grey suit on the red carpet'],
  [23, 'Together', 'Two guests in black evening wear on the red carpet'],
  [24, 'Together', 'Two guests in black and blue gowns on the red carpet'],
  [25, 'Portraits', 'A guest in a dark suit and red tie on the red carpet'],
  [26, 'Together', 'Two guests in red and green gowns at the dinner backdrop'],
  [27, 'Portraits', 'A guest in a green gown at the event backdrop'],
  [28, 'Together', 'Three guests posing together outdoors'],
  [29, 'Portraits', 'A guest in a blue suit posing outdoors'],
  [30, 'Portraits', 'A guest in a black evening gown'],
  [31, 'Together', 'Two guests posing together at the dinner backdrop'],
  [32, 'Together', 'Two guests in formal wear at the dinner backdrop'],
] as const;
const dimensions: Record<number, [number,number]> = {
  1:[733,1100],2:[733,1100],3:[786,1100],4:[786,1100],5:[733,1100],6:[733,1100],7:[733,1100],8:[733,1100],9:[733,1100],10:[1100,733],11:[1100,733],12:[1100,733],13:[1100,733],14:[1100,733],15:[733,1100],16:[786,1100],17:[733,1100],18:[733,1100],19:[786,1100],20:[727,1100],21:[1100,733],22:[733,1100],23:[786,1100],24:[786,1100],25:[786,1100],26:[786,1100],27:[786,1100],28:[733,1100],29:[733,1100],30:[733,1100],31:[786,1100],32:[786,1100],
};
const order = [13,3,10,6,21,23,8,9,12,30,19,7,11,26,29,14,24,2,5,15,4,28,16,1,17,18,20,22,25,27,31,32];
export const memoryPhotos: MemoryPhoto[] = order.map(n => {
  const [,category,alt] = details[n-1]!;
  const [width,height] = dimensions[n]!;
  return { id: String(n).padStart(2,'0'), width, height, category, alt };
});
export const memoryImage = (photo: MemoryPhoto, small = false) => `/media/memory/${small && photo.id !== '17' ? 'thumbs/' : ''}dinner-${photo.id}.webp`;
