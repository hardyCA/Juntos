export const BODA_MEDIA = {
  audio: {
    titanic: "/boda/audio/yiruma.mp3",
  },
  photos: {
    portada: "/boda/fotos/portada.jpg",
    foto1: "/boda/fotos/foto1.jpg",
    foto2: "/boda/fotos/foto2.jpg",
    foto3: "/boda/fotos/foto3.jpg",
    salon: "/boda/fotos/salon.jpg",
    cierre: "/boda/fotos/cierre.jpg",
  },
};

export interface BodaArtist {
  order: number;
  name: string;
  subtitle?: string;
  featured?: boolean;
  image?: string;
}

export const BODA_ARTISTS: BodaArtist[] = [
  {
    order: 1,
    name: "Miguel Orias y Los Ilegales",
    image: "/Portadas_Cartelera/01_Miguel_Orias.jpg",
  },
  {
    order: 2,
    name: "Amar Bolivia de Johnny Luna",
    image: "/Portadas_Cartelera/02_Amar_Bolivia.jpg",
  },
  {
    order: 3,
    name: "Adoyi",
    image: "/Portadas_Cartelera/03_Adoyi.jpg",
  },
  {
    order: 4,
    name: "Nelson Pomita y su Sabor Musical",
    image: "/Portadas_Cartelera/04_Nelson_Pomita.jpg",
  },
  {
    order: 5,
    name: "Amtawi",
    image: "/Portadas_Cartelera/05_Amtawi.jpg",
  },
  {
    order: 6,
    name: "Banda Real Explosión",
    subtitle: "Acompañados de la",
    featured: true,
    image: "/Portadas_Cartelera/06_Real_Explosion.jpg",
  },
  {
    order: 7,
    name: "Sonido Santana",
    subtitle: "Amplificación y Sonido",
    image: "/Portadas_Cartelera/07_Sonido_Santana.jpg",
  },
  {
    order: 8,
    name: "Mariachi La Paz",
    subtitle: "Serenata Especial",
    image: "/Portadas_Cartelera/mariachi%20la%20paz.jpeg",
  },
];

export const BODA_PARENTS_AND_SPONSORS = [
  {
    title: "Padres del Novio",
    names: "Apolinar Chipana Coaquira & Pastora Alfaro de Chipana",
  },
  {
    title: "Padres de la Novia",
    names: "Reynaldo Mayta Fernández & Elvira Mamani de Mayta",
  },
  {
    title: "Padrinos de Religión",
    names: "Santos Tantani Condori & Paulina Tiñini de Tantani",
  },
  {
    title: "Padrinos de Civil",
    names: "Carlos M. Ludeña Mollinedo & Marizabel Lobo Quispe",
  },
  {
    title: "Padrino de Torta",
    names: "Jhasson Chipana Tantani",
  },
  {
    title: "Padrinos de Conteo",
    names: "Ricardo Colque Gutiérrez & Rosmilsi J. Sirpa de Colque",
  },
];

// 5 de diciembre de 2026, 10:30 AM Hora Bolivia (GMT-4)
export const BODA_TARGET_ISO = "2026-12-05T10:30:00-04:00";

export const BODA_VENUES = {
  church: {
    name: "Parroquia Virgen de la Esperanza",
    dateTime: "Sábado 5 de diciembre de 2026 — Hrs. 10:30 AM",
    address:
      "Zona Villa Bolívar Municipal, entre Av. Bolivia y Av. Oleoducto, a 4 cuadras de Cruce Villa Adela",
    mapsUrl: "https://maps.app.goo.gl/CRwHRCaQJdXbfN1dA",
  },
  reception: {
    name: "Salón de Eventos Gigante Rossella",
    dateTime: "Pasada la ceremonia religiosa",
    address:
      "Entre Av. Bolivia y Av. Oleoducto, a 4 cuadras de Cruce Villa Adela",
    mapsUrl: "https://maps.app.goo.gl/V2hNjMZvsQktP4fT9",
  },
  giftsCount: {
    name: "Conteo de Regalos",
    dateTime: "Domingo 6 de diciembre de 2026 — Hrs. 14:00 (2:00 PM)",
    address: "En el mismo Salón de Eventos Gigante Rossella",
  },
};

export const BODA_AFFECTIONATE_NOTE =
  "Aunque el corto tiempo y la distancia no nos permitieron llegar hasta su hogar para entregarle esta invitación en mano como hubiéramos querido, el aprecio que le tenemos es inmenso. Con todo nuestro cariño y respeto, deseamos que nos acompañe a celebrar nuestra unión.";
