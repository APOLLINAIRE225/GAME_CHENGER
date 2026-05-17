export interface Question {
  id: string;
  text: string;
  options: string[];
  answer: string;
  category: string;
}

export interface Devinette {
  id: string;
  text: string;
  hint?: string;
  answer: string;
  acceptedAnswers: string[];
}

export interface ChronologyChallenge {
  id: string;
  title: string;
  events: {
    id: string;
    label: string;
    year: number;
  }[];
}

export const QUIZ_QUESTIONS: Question[] = [
  // Géographie Afrique
  { id: 'q01', text: 'Quelle est la capitale du Cameroun ?', options: ['Douala', 'Yaoundé', 'Bafoussam', 'Ngaoundéré'], answer: 'Yaoundé', category: 'geo' },
  { id: 'q02', text: 'Combien de pays composent l\'Afrique ?', options: ['48', '52', '54', '56'], answer: '54', category: 'geo' },
  { id: 'q03', text: 'Quel est le plus grand pays d\'Afrique ?', options: ['RDC', 'Soudan', 'Algérie', 'Libye'], answer: 'Algérie', category: 'geo' },
  { id: 'q04', text: 'Quelle est la capitale de la Côte d\'Ivoire ?', options: ['Abidjan', 'Yamoussoukro', 'Bouaké', 'Man'], answer: 'Yamoussoukro', category: 'geo' },
  { id: 'q05', text: 'Quel fleuve traverse Le Caire ?', options: ['Congo', 'Niger', 'Nil', 'Zambèze'], answer: 'Nil', category: 'geo' },
  { id: 'q06', text: 'Quelle est la monnaie du Nigéria ?', options: ['Cedi', 'Naira', 'Franc', 'Shilling'], answer: 'Naira', category: 'geo' },
  { id: 'q07', text: 'Quel pays africain a la plus grande population ?', options: ['Éthiopie', 'Égypte', 'RDC', 'Nigéria'], answer: 'Nigéria', category: 'geo' },
  { id: 'q08', text: 'Quelle est la capitale du Sénégal ?', options: ['Dakar', 'Thiès', 'Saint-Louis', 'Ziguinchor'], answer: 'Dakar', category: 'geo' },

  // Sport
  { id: 'q09', text: 'Combien de joueurs dans une équipe de foot ?', options: ['9', '10', '11', '12'], answer: '11', category: 'sport' },
  { id: 'q10', text: 'Quel pays a remporté le plus de Coupes du Monde de foot ?', options: ['Allemagne', 'Italie', 'Brésil', 'Argentine'], answer: 'Brésil', category: 'sport' },
  { id: 'q11', text: 'En combien de sets se joue un match de tennis en Grand Chelem (hommes) ?', options: ['3', '4', '5', '7'], answer: '5', category: 'sport' },
  { id: 'q12', text: 'Quelle nation a remporté la CAN 2021 ?', options: ['Maroc', 'Sénégal', 'Égypte', 'Cameroun'], answer: 'Sénégal', category: 'sport' },
  { id: 'q13', text: 'Combien de points vaut un essai au rugby ?', options: ['3', '4', '5', '7'], answer: '5', category: 'sport' },

  // Culture générale
  { id: 'q14', text: 'Quelle est la planète la plus proche du Soleil ?', options: ['Vénus', 'Terre', 'Mars', 'Mercure'], answer: 'Mercure', category: 'culture' },
  { id: 'q15', text: 'Combien d\'os le corps humain adulte possède-t-il ?', options: ['186', '206', '226', '246'], answer: '206', category: 'culture' },
  { id: 'q16', text: 'Quelle est la langue la plus parlée dans le monde ?', options: ['Anglais', 'Espagnol', 'Mandarin', 'Hindi'], answer: 'Mandarin', category: 'culture' },
  { id: 'q17', text: 'En quelle année l\'homme a-t-il marché sur la Lune ?', options: ['1966', '1969', '1972', '1975'], answer: '1969', category: 'culture' },
  { id: 'q18', text: 'Quelle est la formule chimique de l\'eau ?', options: ['CO2', 'H2O', 'O2', 'NaCl'], answer: 'H2O', category: 'culture' },
  { id: 'q19', text: 'Combien de côtés possède un hexagone ?', options: ['5', '6', '7', '8'], answer: '6', category: 'culture' },
  { id: 'q20', text: 'Quel animal est le plus rapide sur Terre ?', options: ['Lion', 'Guépard', 'Antilope', 'Aigle'], answer: 'Guépard', category: 'culture' },
  { id: 'q21', text: 'Qui a inventé l\'ampoule électrique ?', options: ['Newton', 'Einstein', 'Edison', 'Tesla'], answer: 'Edison', category: 'culture' },
  { id: 'q22', text: 'Quelle est la capitale de la France ?', options: ['Lyon', 'Marseille', 'Paris', 'Bordeaux'], answer: 'Paris', category: 'culture' },
  { id: 'q23', text: 'Combien de continents y a-t-il sur Terre ?', options: ['5', '6', '7', '8'], answer: '7', category: 'culture' },
  { id: 'q24', text: 'Quel est le métal le plus léger ?', options: ['Aluminium', 'Lithium', 'Fer', 'Titane'], answer: 'Lithium', category: 'culture' },
  { id: 'q25', text: 'Combien font 15 × 15 ?', options: ['200', '215', '225', '250'], answer: '225', category: 'maths' },
  { id: 'q26', text: 'Quelle est la racine carrée de 144 ?', options: ['10', '11', '12', '13'], answer: '12', category: 'maths' },
  { id: 'q27', text: 'Quel est le résultat de 2 puissance 10 ?', options: ['512', '1024', '2048', '256'], answer: '1024', category: 'maths' },
  { id: 'q28', text: 'Quelle fraction est égale à 0,25 ?', options: ['1/2', '1/3', '1/4', '1/5'], answer: '1/4', category: 'maths' },
  { id: 'q29', text: 'Quel pays a inventé le papier ?', options: ['Japon', 'Égypte', 'Chine', 'Inde'], answer: 'Chine', category: 'culture' },
  { id: 'q30', text: 'Quel organe pompe le sang dans le corps humain ?', options: ['Poumon', 'Foie', 'Rein', 'Cœur'], answer: 'Cœur', category: 'culture' },
];

export const DEVINETTES: Devinette[] = [
  {
    id: 'd01',
    text: 'Plus je sèche, plus je suis mouillée. Que suis-je ?',
    answer: 'serviette',
    acceptedAnswers: ['serviette', 'une serviette'],
  },
  {
    id: 'd02',
    text: "J'ai des dents mais je ne mords pas. Que suis-je ?",
    answer: 'peigne',
    acceptedAnswers: ['peigne', 'un peigne'],
  },
  {
    id: 'd03',
    text: 'Je cours sans jambes et je dors sans lit. Que suis-je ?',
    answer: 'rivière',
    acceptedAnswers: ['rivière', 'une rivière', 'riviere', 'une riviere'],
  },
  {
    id: 'd04',
    text: 'Plus je suis chaude, plus les gens me fuient. Que suis-je ?',
    answer: 'soleil',
    acceptedAnswers: ['soleil', 'le soleil'],
  },
  {
    id: 'd05',
    text: "J'ai une tête mais pas de corps, une queue mais pas de membres. Que suis-je ?",
    answer: 'pièce',
    acceptedAnswers: ['pièce', 'une pièce', 'pièce de monnaie', 'piece', 'une piece'],
  },
  {
    id: 'd06',
    text: 'Je parle toutes les langues mais je ne dis jamais un mot. Que suis-je ?',
    answer: 'dictionnaire',
    acceptedAnswers: ['dictionnaire', 'un dictionnaire'],
  },
  {
    id: 'd07',
    text: "Plus je grandis, moins on me voit. Que suis-je ?",
    hint: 'Je vis la nuit',
    answer: 'nuit',
    acceptedAnswers: ['nuit', 'la nuit', 'obscurité', 'noir', 'noirceur'],
  },
  {
    id: 'd08',
    text: "On m'achète pour manger, mais on ne me mange jamais. Que suis-je ?",
    answer: 'assiette',
    acceptedAnswers: ['assiette', 'une assiette', 'couverts', 'fourchette'],
  },
  {
    id: 'd09',
    text: 'Je suis toujours devant toi mais ne peut jamais être vu. Que suis-je ?',
    answer: 'futur',
    acceptedAnswers: ['futur', 'le futur', 'avenir', "l'avenir"],
  },
  {
    id: 'd10',
    text: 'Plus on me retire, plus je deviens grand. Que suis-je ?',
    answer: 'trou',
    acceptedAnswers: ['trou', 'un trou'],
  },
  {
    id: 'd11',
    text: "J'ai des aiguilles mais je ne couds pas. Que suis-je ?",
    answer: 'horloge',
    acceptedAnswers: ['horloge', 'une horloge', 'montre', 'une montre', 'pendule'],
  },
  {
    id: 'd12',
    text: 'Je suis blanc quand je suis sale et noir quand je suis propre. Que suis-je ?',
    answer: 'tableau',
    acceptedAnswers: ['tableau', 'un tableau', 'tableau noir', 'ardoise'],
  },
  {
    id: 'd13',
    text: 'Je vole sans ailes et je pleure sans yeux. Que suis-je ?',
    answer: 'nuage',
    acceptedAnswers: ['nuage', 'un nuage'],
  },
  {
    id: 'd14',
    text: "J'ai une bouche mais je ne parle pas, des yeux mais je ne vois pas. Que suis-je ?",
    answer: 'rivière',
    acceptedAnswers: ['rivière', 'une rivière', 'riviere', 'fleuve', 'mer'],
  },
  {
    id: 'd15',
    text: "Tout le monde me soulève mais je ne suis pas lourde. Que suis-je ?",
    answer: 'voix',
    acceptedAnswers: ['voix', 'la voix', 'ma voix'],
  },
];

export const CHRONOLOGY_CHALLENGES: ChronologyChallenge[] = [
  {
    id: 'c01',
    title: 'Classe ces inventions de la plus ancienne à la plus récente',
    events: [
      { id: 'c01_e1', label: 'Téléphone', year: 1876 },
      { id: 'c01_e2', label: 'Ampoule électrique', year: 1879 },
      { id: 'c01_e3', label: 'Avion motorisé', year: 1903 },
      { id: 'c01_e4', label: 'Télévision', year: 1927 },
    ],
  },
  {
    id: 'c02',
    title: 'Remets ces indépendances africaines dans l’ordre',
    events: [
      { id: 'c02_e1', label: 'Ghana', year: 1957 },
      { id: 'c02_e2', label: 'Cameroun', year: 1960 },
      { id: 'c02_e3', label: 'Algérie', year: 1962 },
      { id: 'c02_e4', label: 'Angola', year: 1975 },
    ],
  },
  {
    id: 'c03',
    title: 'Classe ces moments du football mondial',
    events: [
      { id: 'c03_e1', label: 'Première Coupe du Monde', year: 1930 },
      { id: 'c03_e2', label: 'Premier Ballon d’Or', year: 1956 },
      { id: 'c03_e3', label: 'Premier sacre du Cameroun à la CAN', year: 1984 },
      { id: 'c03_e4', label: 'Premier Mondial en Afrique', year: 2010 },
    ],
  },
  {
    id: 'c04',
    title: 'Remets ces événements spatiaux dans l’ordre',
    events: [
      { id: 'c04_e1', label: 'Spoutnik 1', year: 1957 },
      { id: 'c04_e2', label: 'Premier homme dans l’espace', year: 1961 },
      { id: 'c04_e3', label: 'Premier pas sur la Lune', year: 1969 },
      { id: 'c04_e4', label: 'Premier vol de la navette Columbia', year: 1981 },
    ],
  },
  {
    id: 'c05',
    title: 'Classe ces grandes sorties tech de la plus ancienne à la plus récente',
    events: [
      { id: 'c05_e1', label: 'Windows 95', year: 1995 },
      { id: 'c05_e2', label: 'Google', year: 1998 },
      { id: 'c05_e3', label: 'Facebook', year: 2004 },
      { id: 'c05_e4', label: 'iPhone', year: 2007 },
    ],
  },
];
