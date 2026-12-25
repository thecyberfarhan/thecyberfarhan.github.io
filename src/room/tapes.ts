// The music in the room: Farhan's own cassettes, picked from his Spotify playlists. To change a tape, change this list and nothing else.
// file is an MP3 on this site (/room/tapes/...): only for songs whose owner said
// yes to that, in writing. start is the second where the part everybody knows begins: the song starts there and then simply goes on. A song without a file is only a name on the list, and a tape without files plays the room's own music.
export interface Song { title: string; by: string; file?: string; start?: number }
export interface Cassette { label: string; name: string; hidden?: boolean; ink: string; paper: string; songs: Song[] }
const nfak = 'Nusrat Fateh Ali Khan', arijit = 'Arijit Singh';
export const CASSETTES: Cassette[] = [
  { label: 'NFAK', name: 'NFAK', ink: '#1d3f8a', paper: '#f2ead2', songs: [
    { title: 'Halka Halka Saroor', by: nfak }, { title: 'Sanson Ki Mala', by: nfak }, { title: 'Mere Rashke Qamar', by: nfak }, { title: 'Kali Kali Zulfon Ke Phande', by: nfak }, { title: 'Tumhain Dillagi Bhool Jani Paray Gi', by: nfak }, { title: 'Mast Nazron Se Allah Bachae', by: nfak }, { title: 'Biba Sada Dil Morr De', by: nfak } ] },
  { label: 'PUNJABI', name: 'Punjabi', ink: '#a8301c', paper: '#f4d98a', songs: [
    { title: 'Bolve', by: 'Sukshinder Shinda, Madan Maddi' }, { title: 'Yaar Anmulle', by: 'Sharry Mann' }, { title: 'Ki Samjhaiye', by: 'Amrinder Gill' }, { title: 'One Love', by: 'Shubh' }, { title: 'Cheques', by: 'Shubh' }, { title: 'Wavy', by: 'Karan Aujla' }, { title: 'No Love', by: 'Shubh' } ] },
  { label: 'HINDI', name: 'Hindi', ink: '#5b2a86', paper: '#e9dff2', songs: [
    { title: 'Tera Mera Rishta', by: 'Mustafa Zahid' }, { title: 'Ae Dil Hai Mushkil', by: arijit }, { title: 'Khairiyat', by: arijit }, { title: 'O Maahi', by: arijit }, { title: 'Gulabi Aankhen', by: 'Sanam' }, { title: 'Tera Fitoor', by: arijit }, { title: 'Soulmate', by: 'Badshah, Arijit Singh' } ] },
  { label: 'HYPE', name: 'Hype', ink: '#14532d', paper: '#cfe8b0', songs: [
    { title: 'Magic in the Air', by: 'Magic System, Chawki' }, { title: 'Football', by: 'Mansour' }, { title: 'Naam Chale', by: 'Vikram Sarkar' }, { title: 'Arjan Vailly', by: 'Manan Bhardwaj, Bhupinder Babbal' }, { title: 'We Rollin', by: 'Shubh' }, { title: 'MVP', by: 'Shubh' }, { title: 'Ratta Maar', by: 'Vishal-Shekhar, Shefali Alvares' } ] },
  // not on the desk: it has to be found
  { label: 'do not lend', name: 'The tape from the drawer', hidden: true, ink: '#23262b', paper: '#ffffff', songs: [
    { title: 'Bairan', by: 'Banjaare' }, { title: 'Barsaat', by: 'Banjaare' } ] },
];
