// The music in the room: Farhan's own cassettes, picked from his Spotify playlists. To change a tape, change this list and nothing else.
// id is the end of the song's address on Spotify, for the link. file is an MP3 on this site (/room/tapes/...): only for songs whose owner said
// yes to that, in writing. start is the second where the part everybody knows begins: the song starts there and then simply goes on. A song without a file is a link, and a tape without files plays the room's own music.
export interface Song { id: string; title: string; by: string; file?: string; start?: number }
export const songUrl = (s: Song) => `https://open.spotify.com/track/${s.id}`;
export interface Cassette { label: string; name: string; hidden?: boolean; ink: string; paper: string; songs: Song[] }
const nfak = 'Nusrat Fateh Ali Khan', arijit = 'Arijit Singh';
export const CASSETTES: Cassette[] = [
  { label: 'NFAK', name: 'NFAK', ink: '#1d3f8a', paper: '#f2ead2', songs: [
    { id: '3JpgL5TzK5mqcwjPUKlF54', title: 'Halka Halka Saroor', by: nfak }, { id: '48NOGLR1kttuaPAQMKQavI', title: 'Sanson Ki Mala', by: nfak }, { id: '4sNiMTu47WkUgW87qeUlWF', title: 'Mere Rashke Qamar', by: nfak }, { id: '0FTfaxNtqgYbqPPcrWQ1IS', title: 'Kali Kali Zulfon Ke Phande', by: nfak }, { id: '60I2AHb0MzcbZaUuBWiN3k', title: 'Tumhain Dillagi Bhool Jani Paray Gi', by: nfak }, { id: '1Ix5hQLZLZpAvnghM8QDE8', title: 'Mast Nazron Se Allah Bachae', by: nfak }, { id: '2bQA5NdKMwfXc2R1M7nr5y', title: 'Biba Sada Dil Morr De', by: nfak } ] },
  { label: 'PUNJABI', name: 'Punjabi', ink: '#a8301c', paper: '#f4d98a', songs: [
    { id: '6Cropg224Nfp3jNWjKuQjy', title: 'Bolve', by: 'Sukshinder Shinda, Madan Maddi' }, { id: '0fl2taf7rAfujxUOuyoZeq', title: 'Yaar Anmulle', by: 'Sharry Mann' }, { id: '5lCZL5Y3ft96K2wxXoT0fZ', title: 'Ki Samjhaiye', by: 'Amrinder Gill' }, { id: '5ZLkihi6DVsHwDL3B8ym1t', title: 'One Love', by: 'Shubh' }, { id: '4eBvRhTJ2AcxCsbfTUjoRp', title: 'Cheques', by: 'Shubh' }, { id: '4d2jV5fmX6hbRwaRbY39dt', title: 'Wavy', by: 'Karan Aujla' }, { id: '08Isz2ETWSBhvIl8UpKYsp', title: 'No Love', by: 'Shubh' } ] },
  { label: 'HINDI', name: 'Hindi', ink: '#5b2a86', paper: '#e9dff2', songs: [
    { id: '23T4WcVkvuaAEOgXr848i1', title: 'Tera Mera Rishta', by: 'Mustafa Zahid' }, { id: '1UWacd8x8tPPwmrPB1MoBI', title: 'Ae Dil Hai Mushkil', by: arijit }, { id: '5O932cZmzOZGOGZz9RHx20', title: 'Khairiyat', by: arijit }, { id: '6bmmHeCvZI92pRiTHxEdTC', title: 'O Maahi', by: arijit }, { id: '1ccZZf0IQi5y0bHMl2aGDF', title: 'Gulabi Aankhen', by: 'Sanam' }, { id: '1YMLgvsQdE27r30q0fsLeV', title: 'Tera Fitoor', by: arijit }, { id: '1tf2iody5iRLYYPDSBpzRc', title: 'Soulmate', by: 'Badshah, Arijit Singh' } ] },
  { label: 'HYPE', name: 'Hype', ink: '#14532d', paper: '#cfe8b0', songs: [
    { id: '3s6ltUrI93LBKU8taezsLn', title: 'Magic in the Air', by: 'Magic System, Chawki' }, { id: '2zIkurd3HNQrk1dnjHwi7y', title: 'Football', by: 'Mansour' }, { id: '6M6Jgms4Z3x5xYLbnMk5TU', title: 'Naam Chale', by: 'Vikram Sarkar' }, { id: '4ApCig0GTR4IEp7Ijsyo3r', title: 'Arjan Vailly', by: 'Manan Bhardwaj, Bhupinder Babbal' }, { id: '6ZYxNjuAU9Vy3VtF6W1dtE', title: 'We Rollin', by: 'Shubh' }, { id: '5BQePe9rcCJozHK3oPayYk', title: 'MVP', by: 'Shubh' }, { id: '24wb8Da2xkll8xZTjz0P6J', title: 'Ratta Maar', by: 'Vishal-Shekhar, Shefali Alvares' } ] },
  // not on the desk: it has to be found
  { label: 'do not lend', name: 'The tape from the drawer', hidden: true, ink: '#23262b', paper: '#ffffff', songs: [
    { id: '0RsH8g8DxdYZgdGcod5I36', title: 'Bairan', by: 'Banjaare' }, { id: '2iUPgbjfgsnqzaFBgtuXfx', title: 'Barsaat', by: 'Banjaare' } ] },
];
