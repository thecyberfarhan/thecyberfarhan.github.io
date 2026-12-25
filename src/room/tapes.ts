// The music in the room: Farhan's own cassettes, picked from his Spotify playlists. To change a tape, change this list and nothing else.
// The songs are played by YouTube's own player, from the artists' and labels' uploads; id is the video's id there.
export interface Song { id: string; title: string; by: string }
export interface Cassette { label: string; name: string; hidden?: boolean; ink: string; paper: string; songs: Song[] }
const nfak = 'Nusrat Fateh Ali Khan', arijit = 'Arijit Singh';
export const CASSETTES: Cassette[] = [
  { label: 'NFAK', name: 'NFAK', ink: '#1d3f8a', paper: '#f2ead2', songs: [
    { id: 'D8l3fLJ1Klw', title: 'Yeh Jo Halka Halka Saroor', by: nfak }, { id: 'ha8IT9xiKLo', title: 'Sanson Ki Mala', by: nfak }, { id: 'gY01irEl8Eo', title: 'Mere Rashke Qamar', by: nfak }, { id: 'lsqsggtTZfs', title: 'Kali Kali Zulfon Ke Phande', by: nfak }, { id: 'X0aWquXGXXU', title: 'Tumhain Dillagi Bhool Jani Paray Gi', by: nfak } ] },
  { label: 'PUNJABI', name: 'Punjabi', ink: '#a8301c', paper: '#f4d98a', songs: [
    { id: '1QeYzf7kpH4', title: 'Bolve', by: 'Sukshinder Shinda, Madan Maddi' }, { id: 'iiQmg8Sldu8', title: 'Yaar Anmulle', by: 'Sharry Mann' }, { id: 'Ct9e00Cts94', title: 'Ki Samjhaiye', by: 'Amrinder Gill' }, { id: '0pWsCiBvLOk', title: 'One Love', by: 'Shubh' }, { id: '4tywp83zkmk', title: 'Cheques', by: 'Shubh' }, { id: 'XTp5jaRU3Ws', title: 'Wavy', by: 'Karan Aujla' } ] },
  { label: 'HINDI', name: 'Hindi', ink: '#5b2a86', paper: '#e9dff2', songs: [
    { id: '0J0HZrDvbjY', title: 'Tera Mera Rishta', by: 'Mustafa Zahid' }, { id: '6FURuLYrR_Q', title: 'Ae Dil Hai Mushkil', by: arijit }, { id: 'hoNb6HuNmU0', title: 'Khairiyat', by: arijit }, { id: 'Etkd-07gnxM', title: 'O Maahi', by: arijit }, { id: 'hgi2MYAFgE8', title: 'Gulabi Aankhen', by: 'Sanam' }, { id: 'IFGM4pOPXvA', title: 'Tera Fitoor', by: arijit } ] },
  { label: 'HIGH ENERGY', name: 'High energy', ink: '#14532d', paper: '#cfe8b0', songs: [
    { id: 'BAkqJT_sMKQ', title: 'Magic in the Air', by: 'Magic System, Chawki' }, { id: 'NrUW28Or2iM', title: 'Football', by: 'Mansour' }, { id: 'tYKrORILFOg', title: 'Naam Chale', by: 'Vikram Sarkar' } ] },
  // not on the desk: it has to be found
  { label: 'do not lend', name: 'The tape from the drawer', hidden: true, ink: '#23262b', paper: '#ffffff', songs: [
    { id: 'oafxkMv4xnc', title: 'Bairan', by: 'Banjaare' }, { id: 'ebZj_nrmH-c', title: 'Barsaat', by: 'Banjaare' } ] },
];
