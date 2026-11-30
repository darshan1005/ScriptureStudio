export interface CanonicalBookTranslation {
  order: number;
  testament: 'OT' | 'NT';
  name: string;
  abbreviation: string;
  teluguName: string;
  teluguAbbreviation: string;
  aliases: string[];
}

export const CANONICAL_BOOK_TRANSLATIONS: CanonicalBookTranslation[] = [
  // Old Testament (39 books)
  {
    order: 1,
    testament: 'OT',
    name: 'Genesis',
    abbreviation: 'Gen',
    teluguName: 'ఆదికాండము',
    teluguAbbreviation: 'ఆది',
    aliases: ['ge', 'gn', 'ఆదికాండం', 'ఆది'],
  },
  {
    order: 2,
    testament: 'OT',
    name: 'Exodus',
    abbreviation: 'Exod',
    teluguName: 'నిర్గమకాండము',
    teluguAbbreviation: 'నిర్గమ',
    aliases: ['ex', 'exo', 'నిర్గమకాండం', 'నిర్గమ'],
  },
  {
    order: 3,
    testament: 'OT',
    name: 'Leviticus',
    abbreviation: 'Lev',
    teluguName: 'లేవీయకాండము',
    teluguAbbreviation: 'లేవీయ',
    aliases: ['le', 'lv', 'లేవీయకాండం', 'లేవీ'],
  },
  {
    order: 4,
    testament: 'OT',
    name: 'Numbers',
    abbreviation: 'Num',
    teluguName: 'సంఖ్యాకాండము',
    teluguAbbreviation: 'సంఖ్యా',
    aliases: ['nu', 'nm', 'nb', 'సంఖ్యాకాండం', 'సంఖ్య'],
  },
  {
    order: 5,
    testament: 'OT',
    name: 'Deuteronomy',
    abbreviation: 'Deut',
    teluguName: 'ద్వితీయోపదేశకాండము',
    teluguAbbreviation: 'ద్వితీయో',
    aliases: ['dt', 'de', 'ద్వితీయోపదేశకాండం', 'ద్వితీయ'],
  },
  {
    order: 6,
    testament: 'OT',
    name: 'Joshua',
    abbreviation: 'Josh',
    teluguName: 'యెహోషువ',
    teluguAbbreviation: 'యెహో',
    aliases: ['jos', 'jsh', 'యెహోషువా', 'యెహో'],
  },
  {
    order: 7,
    testament: 'OT',
    name: 'Judges',
    abbreviation: 'Judg',
    teluguName: 'న్యాయాధిపతులు',
    teluguAbbreviation: 'న్యాయా',
    aliases: ['jdg', 'jg', 'jdgs', 'న్యాయాధిపతుల గ్రంథము', 'న్యాయా'],
  },
  {
    order: 8,
    testament: 'OT',
    name: 'Ruth',
    abbreviation: 'Ruth',
    teluguName: 'రూతు',
    teluguAbbreviation: 'రూతు',
    aliases: ['rth', 'ru', 'రూతు గ్రంథము'],
  },
  {
    order: 9,
    testament: 'OT',
    name: '1 Samuel',
    abbreviation: '1Sam',
    teluguName: '1 సమూయేలు',
    teluguAbbreviation: '1 సమూ',
    aliases: ['1 sa', '1samuel', 'i samuel', '1s', '1 సమూయేలు', '1సమూయేలు', '1 సమూ'],
  },
  {
    order: 10,
    testament: 'OT',
    name: '2 Samuel',
    abbreviation: '2Sam',
    teluguName: '2 సమూయేలు',
    teluguAbbreviation: '2 సమూ',
    aliases: ['2 sa', '2samuel', 'ii samuel', '2s', '2 సమూయేలు', '2సమూయేలు', '2 సమూ'],
  },
  {
    order: 11,
    testament: 'OT',
    name: '1 Kings',
    abbreviation: '1Kgs',
    teluguName: '1 రాజులు',
    teluguAbbreviation: '1 రాజు',
    aliases: ['1 ki', '1kings', 'i kings', '1k', '1 రాజులు', '1రాజులు', '1 రాజు'],
  },
  {
    order: 12,
    testament: 'OT',
    name: '2 Kings',
    abbreviation: '2Kgs',
    teluguName: '2 రాజులు',
    teluguAbbreviation: '2 రాజు',
    aliases: ['2 ki', '2kings', 'ii kings', '2k', '2 రాజులు', '2రాజులు', '2 రాజు'],
  },
  {
    order: 13,
    testament: 'OT',
    name: '1 Chronicles',
    abbreviation: '1Chr',
    teluguName: '1 దినవృత్తాంతములు',
    teluguAbbreviation: '1 దిన',
    aliases: ['1 ch', '1chron', 'i chron', '1 దినవృత్తాంతములు', '1దినవృత్తాంతములు', '1 దిన'],
  },
  {
    order: 14,
    testament: 'OT',
    name: '2 Chronicles',
    abbreviation: '2Chr',
    teluguName: '2 దినవృత్తాంతములు',
    teluguAbbreviation: '2 దిన',
    aliases: ['2 ch', '2chron', 'ii chron', '2 దినవృత్తాంతములు', '2దినవృత్తాంతములు', '2 దిన'],
  },
  {
    order: 15,
    testament: 'OT',
    name: 'Ezra',
    abbreviation: 'Ezra',
    teluguName: 'ఎజ్రా',
    teluguAbbreviation: 'ఎజ్రా',
    aliases: ['ezr', 'ఎజ్రా గ్రంథము'],
  },
  {
    order: 16,
    testament: 'OT',
    name: 'Nehemiah',
    abbreviation: 'Neh',
    teluguName: 'నెహెమ్యా',
    teluguAbbreviation: 'నెహె',
    aliases: ['ne', 'నెహెమ్యా గ్రంథము', 'నెహె'],
  },
  {
    order: 17,
    testament: 'OT',
    name: 'Esther',
    abbreviation: 'Esth',
    teluguName: 'ఎస్తేరు',
    teluguAbbreviation: 'ఎస్తే',
    aliases: ['es', 'ఎస్తేరు గ్రంథము', 'ఎస్తే'],
  },
  {
    order: 18,
    testament: 'OT',
    name: 'Job',
    abbreviation: 'Job',
    teluguName: 'యోబు',
    teluguAbbreviation: 'యోబు',
    aliases: ['jb', 'యోబు గ్రంథము'],
  },
  {
    order: 19,
    testament: 'OT',
    name: 'Psalms',
    abbreviation: 'Ps',
    teluguName: 'కీర్తనలు',
    teluguAbbreviation: 'కీర్తన',
    aliases: ['psalm', 'psa', 'pss', 'కీర్తనల గ్రంథము', 'కీర్తనలు', 'కీర్తన'],
  },
  {
    order: 20,
    testament: 'OT',
    name: 'Proverbs',
    abbreviation: 'Prov',
    teluguName: 'సామెతలు',
    teluguAbbreviation: 'సామె',
    aliases: ['pr', 'prv', 'సామెతల గ్రంథము', 'సామెతలు', 'సామె'],
  },
  {
    order: 21,
    testament: 'OT',
    name: 'Ecclesiastes',
    abbreviation: 'Eccl',
    teluguName: 'ప్రసంగి',
    teluguAbbreviation: 'ప్రసంగి',
    aliases: ['ecc', 'ec', 'ప్రసంగి గ్రంథము'],
  },
  {
    order: 22,
    testament: 'OT',
    name: 'Song of Solomon',
    abbreviation: 'Song',
    teluguName: 'పరమగీతము',
    teluguAbbreviation: 'పరమ',
    aliases: ['song of songs', 'sos', 'canticles', 'పరమగీతములు', 'పరమగీతం', 'పరమ'],
  },
  {
    order: 23,
    testament: 'OT',
    name: 'Isaiah',
    abbreviation: 'Isa',
    teluguName: 'యెషయా',
    teluguAbbreviation: 'యెష',
    aliases: ['is', 'యెషయా గ్రంథము', 'యెష'],
  },
  {
    order: 24,
    testament: 'OT',
    name: 'Jeremiah',
    abbreviation: 'Jer',
    teluguName: 'యిర్మీయా',
    teluguAbbreviation: 'యిర్మీ',
    aliases: ['je', 'jr', 'యిర్మీయా గ్రంథము', 'యిర్మీ'],
  },
  {
    order: 25,
    testament: 'OT',
    name: 'Lamentations',
    abbreviation: 'Lam',
    teluguName: 'విలాపవాక్యములు',
    teluguAbbreviation: 'విలాప',
    aliases: ['la', 'విలాపవాక్యాలు', 'విలాప'],
  },
  {
    order: 26,
    testament: 'OT',
    name: 'Ezekiel',
    abbreviation: 'Ezek',
    teluguName: 'యెహెజ్కేలు',
    teluguAbbreviation: 'యెహెజ్కే',
    aliases: ['eze', 'ezk', 'యెహెజ్కేలు గ్రంథము', 'యెహెజ్కేలు'],
  },
  {
    order: 27,
    testament: 'OT',
    name: 'Daniel',
    abbreviation: 'Dan',
    teluguName: 'దానియేలు',
    teluguAbbreviation: 'దాని',
    aliases: ['da', 'dn', 'దానియేలు గ్రంథము', 'దాని'],
  },
  {
    order: 28,
    testament: 'OT',
    name: 'Hosea',
    abbreviation: 'Hos',
    teluguName: 'హోషేయ',
    teluguAbbreviation: 'హోషే',
    aliases: ['ho', 'హోషేయ గ్రంథము', 'హోషే'],
  },
  {
    order: 29,
    testament: 'OT',
    name: 'Joel',
    abbreviation: 'Joel',
    teluguName: 'యోవేలు',
    teluguAbbreviation: 'యోవే',
    aliases: ['jl', 'యోవేలు గ్రంథము', 'యోవే'],
  },
  {
    order: 30,
    testament: 'OT',
    name: 'Amos',
    abbreviation: 'Amos',
    teluguName: 'ఆమోసు',
    teluguAbbreviation: 'ఆమో',
    aliases: ['am', 'ఆమోసు గ్రంథము', 'ఆమో'],
  },
  {
    order: 31,
    testament: 'OT',
    name: 'Obadiah',
    abbreviation: 'Obad',
    teluguName: 'ఓబద్యా',
    teluguAbbreviation: 'ఓబ',
    aliases: ['ob', 'ఓబద్యా గ్రంథము', 'ఓబ'],
  },
  {
    order: 32,
    testament: 'OT',
    name: 'Jonah',
    abbreviation: 'Jonah',
    teluguName: 'యోనా',
    teluguAbbreviation: 'యోనా',
    aliases: ['jnh', 'jon', 'యోనా గ్రంథము'],
  },
  {
    order: 33,
    testament: 'OT',
    name: 'Micah',
    abbreviation: 'Mic',
    teluguName: 'మీకా',
    teluguAbbreviation: 'మీకా',
    aliases: ['mc', 'మీకా గ్రంథము'],
  },
  {
    order: 34,
    testament: 'OT',
    name: 'Nahum',
    abbreviation: 'Nah',
    teluguName: 'నహూము',
    teluguAbbreviation: 'నహూ',
    aliases: ['na', 'నహూము గ్రంథము', 'నహూ'],
  },
  {
    order: 35,
    testament: 'OT',
    name: 'Habakkuk',
    abbreviation: 'Hab',
    teluguName: 'హబక్కూకు',
    teluguAbbreviation: 'హబ',
    aliases: ['hb', 'హబక్కూకు గ్రంథము', 'హబ'],
  },
  {
    order: 36,
    testament: 'OT',
    name: 'Zephaniah',
    abbreviation: 'Zeph',
    teluguName: 'జెఫన్యా',
    teluguAbbreviation: 'జెఫ',
    aliases: ['zep', 'zp', 'జెఫన్యా గ్రంథము', 'జెఫ'],
  },
  {
    order: 37,
    testament: 'OT',
    name: 'Haggai',
    abbreviation: 'Hag',
    teluguName: 'హగ్గయి',
    teluguAbbreviation: 'హగ్గ',
    aliases: ['hg', 'హగ్గయి గ్రంథము', 'హగ్గ'],
  },
  {
    order: 38,
    testament: 'OT',
    name: 'Zechariah',
    abbreviation: 'Zech',
    teluguName: 'జెకర్యా',
    teluguAbbreviation: 'జెక',
    aliases: ['zec', 'zc', 'జెకర్యా గ్రంథము', 'జెక'],
  },
  {
    order: 39,
    testament: 'OT',
    name: 'Malachi',
    abbreviation: 'Mal',
    teluguName: 'మలాకీ',
    teluguAbbreviation: 'మలా',
    aliases: ['ml', 'మలాకీ గ్రంథము', 'మలా'],
  },

  // New Testament (27 books)
  {
    order: 40,
    testament: 'NT',
    name: 'Matthew',
    abbreviation: 'Matt',
    teluguName: 'మత్తయి',
    teluguAbbreviation: 'మత్తయి',
    aliases: ['mt', 'mat', 'మత్తయి సువార్త', 'మత్తయి'],
  },
  {
    order: 41,
    testament: 'NT',
    name: 'Mark',
    abbreviation: 'Mark',
    teluguName: 'మార్కు',
    teluguAbbreviation: 'మార్కు',
    aliases: ['mk', 'mrk', 'మార్కు సువార్త', 'మార్కు'],
  },
  {
    order: 42,
    testament: 'NT',
    name: 'Luke',
    abbreviation: 'Luke',
    teluguName: 'లూకా',
    teluguAbbreviation: 'లూకా',
    aliases: ['lk', 'luk', 'లూకా సువార్త', 'లూకా'],
  },
  {
    order: 43,
    testament: 'NT',
    name: 'John',
    abbreviation: 'John',
    teluguName: 'యోహాను',
    teluguAbbreviation: 'యోహాను',
    aliases: ['jn', 'jhn', 'యోహాను సువార్త', 'యోహాను'],
  },
  {
    order: 44,
    testament: 'NT',
    name: 'Acts',
    abbreviation: 'Acts',
    teluguName: 'అపొస్తలుల కార్యములు',
    teluguAbbreviation: 'అపొస్తలుల',
    aliases: ['ac', 'act', 'అపొస్తలుల కార్యాలు', 'అపొస్తలుల'],
  },
  {
    order: 45,
    testament: 'NT',
    name: 'Romans',
    abbreviation: 'Rom',
    teluguName: 'రోమీయులకు',
    teluguAbbreviation: 'రోమీ',
    aliases: ['ro', 'rm', 'రోమీయులకు పత్రిక', 'రోమీ'],
  },
  {
    order: 46,
    testament: 'NT',
    name: '1 Corinthians',
    abbreviation: '1Cor',
    teluguName: '1 కొరింథీయులకు',
    teluguAbbreviation: '1 కొరిం',
    aliases: ['1 co', '1corinthians', 'i cor', '1 కొరింథీయులకు', '1కొరింథీయులకు', '1 కొరిం'],
  },
  {
    order: 47,
    testament: 'NT',
    name: '2 Corinthians',
    abbreviation: '2Cor',
    teluguName: '2 కొరింథీయులకు',
    teluguAbbreviation: '2 కొరిం',
    aliases: ['2 co', '2corinthians', 'ii cor', '2 కొరింథీయులకు', '2కొరింథీయులకు', '2 కొరిం'],
  },
  {
    order: 48,
    testament: 'NT',
    name: 'Galatians',
    abbreviation: 'Gal',
    teluguName: 'గలతీయులకు',
    teluguAbbreviation: 'గలతీ',
    aliases: ['ga', 'గలతీయులకు పత్రిక', 'గలతీ'],
  },
  {
    order: 49,
    testament: 'NT',
    name: 'Ephesians',
    abbreviation: 'Eph',
    teluguName: 'ఎఫెసీయులకు',
    teluguAbbreviation: 'ఎఫెసీ',
    aliases: ['ep', 'ఎఫెసీయులకు పత్రిక', 'ఎఫెసీ'],
  },
  {
    order: 50,
    testament: 'NT',
    name: 'Philippians',
    abbreviation: 'Phil',
    teluguName: 'ఫిలిప్పీయులకు',
    teluguAbbreviation: 'ఫిలిప్పీ',
    aliases: ['php', 'philip', 'ఫిలిప్పీయులకు పత్రిక', 'ఫిలిప్పీ'],
  },
  {
    order: 51,
    testament: 'NT',
    name: 'Colossians',
    abbreviation: 'Col',
    teluguName: 'కొలొస్సయులకు',
    teluguAbbreviation: 'కొలొస్స',
    aliases: ['coloss', 'కొలొస్సయులకు పత్రిక', 'కొలొస్స'],
  },
  {
    order: 52,
    testament: 'NT',
    name: '1 Thessalonians',
    abbreviation: '1Thess',
    teluguName: '1 థెస్సలొనీకయులకు',
    teluguAbbreviation: '1 థెస్స',
    aliases: ['1 th', '1thes', 'i thes', '1 థెస్సలొనీకయులకు', '1థెస్సలొనీకయులకు', '1 థెస్స'],
  },
  {
    order: 53,
    testament: 'NT',
    name: '2 Thessalonians',
    abbreviation: '2Thess',
    teluguName: '2 థెస్సలొనీకయులకు',
    teluguAbbreviation: '2 థెస్స',
    aliases: ['2 th', '2thes', 'ii thes', '2 థెస్సలొనీకయులకు', '2థెస్సలొనీకయులకు', '2 థెస్స'],
  },
  {
    order: 54,
    testament: 'NT',
    name: '1 Timothy',
    abbreviation: '1Tim',
    teluguName: '1 తిమోతికి',
    teluguAbbreviation: '1 తిమో',
    aliases: ['1 ti', '1timothy', 'i tim', '1 తిమోతికి', '1తిమోతికి', '1 తిమో'],
  },
  {
    order: 55,
    testament: 'NT',
    name: '2 Timothy',
    abbreviation: '2Tim',
    teluguName: '2 తిమోతికి',
    teluguAbbreviation: '2 తిమో',
    aliases: ['2 ti', '2timothy', 'ii tim', '2 తిమోతికి', '2తిమోతికి', '2 తిమో'],
  },
  {
    order: 56,
    testament: 'NT',
    name: 'Titus',
    abbreviation: 'Titus',
    teluguName: 'తీతుకు',
    teluguAbbreviation: 'తీతు',
    aliases: ['tit', 'ti', 'తీతుకు పత్రిక', 'తీతు'],
  },
  {
    order: 57,
    testament: 'NT',
    name: 'Philemon',
    abbreviation: 'Phlm',
    teluguName: 'ఫిలేమోనుకు',
    teluguAbbreviation: 'ఫిలే',
    aliases: ['phm', 'pm', 'ఫిలేమోనుకు పత్రిక', 'ఫిలే'],
  },
  {
    order: 58,
    testament: 'NT',
    name: 'Hebrews',
    abbreviation: 'Heb',
    teluguName: 'హెబ్రీయులకు',
    teluguAbbreviation: 'హెబ్రీ',
    aliases: ['he', 'హెబ్రీయులకు పత్రిక', 'హెబ్రీ'],
  },
  {
    order: 59,
    testament: 'NT',
    name: 'James',
    abbreviation: 'Jas',
    teluguName: 'యాకోబు',
    teluguAbbreviation: 'యాకోబు',
    aliases: ['jm', 'ja', 'jam', 'యాకోబు పత్రిక', 'యాకోబు'],
  },
  {
    order: 60,
    testament: 'NT',
    name: '1 Peter',
    abbreviation: '1Pet',
    teluguName: '1 పేతురు',
    teluguAbbreviation: '1 పేతు',
    aliases: ['1 pe', '1pt', 'i pet', '1 పేతురు', '1పేతురు', '1 పేతు'],
  },
  {
    order: 61,
    testament: 'NT',
    name: '2 Peter',
    abbreviation: '2Pet',
    teluguName: '2 పేతురు',
    teluguAbbreviation: '2 పేతు',
    aliases: ['2 pe', '2pt', 'ii pet', '2 పేతురు', '2పేతురు', '2 పేతు'],
  },
  {
    order: 62,
    testament: 'NT',
    name: '1 John',
    abbreviation: '1John',
    teluguName: '1 యోహాను',
    teluguAbbreviation: '1 యోహా',
    aliases: ['1 jn', '1 jhn', 'i john', '1 యోహాను', '1యోహాను', '1 యోహా'],
  },
  {
    order: 63,
    testament: 'NT',
    name: '2 John',
    abbreviation: '2John',
    teluguName: '2 యోహాను',
    teluguAbbreviation: '2 యోహా',
    aliases: ['2 jn', '2 jhn', 'ii john', '2 యోహాను', '2యోహాను', '2 యోహా'],
  },
  {
    order: 64,
    testament: 'NT',
    name: '3 John',
    abbreviation: '3John',
    teluguName: '3 యోహాను',
    teluguAbbreviation: '3 యోహా',
    aliases: ['3 jn', '3 jhn', 'iii john', '3 యోహాను', '3యోహాను', '3 యోహా'],
  },
  {
    order: 65,
    testament: 'NT',
    name: 'Jude',
    abbreviation: 'Jude',
    teluguName: 'యూదా',
    teluguAbbreviation: 'యూదా',
    aliases: ['jd', 'యూదా పత్రిక'],
  },
  {
    order: 66,
    testament: 'NT',
    name: 'Revelation',
    abbreviation: 'Rev',
    teluguName: 'ప్రకటన గ్రంథము',
    teluguAbbreviation: 'ప్రకటన',
    aliases: ['re', 'apocalypse', 'ప్రకటన', 'ప్రకటన గ్రంథం'],
  },
];

export function findBookTranslation(inputNameOrOrder: string | number): CanonicalBookTranslation | null {
  if (typeof inputNameOrOrder === 'number') {
    return CANONICAL_BOOK_TRANSLATIONS.find((b) => b.order === inputNameOrOrder) || null;
  }
  if (!inputNameOrOrder || typeof inputNameOrOrder !== 'string') return null;
  let clean = inputNameOrOrder.trim().toLowerCase().replace(/\./g, '');

  if (clean.includes('_')) {
    clean = clean.split('_').slice(1).join('_').toLowerCase();
  }

  for (const book of CANONICAL_BOOK_TRANSLATIONS) {
    if (book.name.toLowerCase() === clean) return book;
    if (book.abbreviation.toLowerCase() === clean) return book;
    if (book.teluguName.toLowerCase() === clean) return book;
    if (book.teluguAbbreviation.toLowerCase() === clean) return book;
    for (const alias of book.aliases) {
      if (alias.toLowerCase() === clean) return book;
    }
  }

  // Prefix match
  for (const book of CANONICAL_BOOK_TRANSLATIONS) {
    if (book.name.toLowerCase().startsWith(clean)) return book;
    if (book.teluguName.toLowerCase().startsWith(clean)) return book;
  }

  return null;
}

export function getTeluguBookName(orderOrName: number | string): string | null {
  const b = findBookTranslation(orderOrName);
  return b?.teluguName || null;
}

export function getEnglishBookName(orderOrName: number | string): string | null {
  const b = findBookTranslation(orderOrName);
  return b?.name || null;
}

/**
 * Formats a scripture reference into a bilingual display string:
 * "English Reference • Telugu Reference"
 * e.g. "Psalms 1:1 • కీర్తనలు 1:1"
 * e.g. "Genesis 1:5 • ఆదికాండము 1:5"
 * e.g. "John 3:16 • యోహాను 3:16"
 */
export function formatBilingualReference(
  bookOrRef: string,
  chapter?: number,
  startVerse?: number,
  endVerse?: number
): string {
  if (!bookOrRef) return '';

  // If invoked with separate (book, chapter, startVerse, endVerse)
  if (typeof chapter === 'number') {
    const canonical = findBookTranslation(bookOrRef);
    const engName = canonical?.name || bookOrRef;
    const telName = canonical?.teluguName;
    const versePart = `${chapter}:${startVerse ?? 1}${
      endVerse && endVerse > (startVerse ?? 1) ? `-${endVerse}` : ''
    }`;
    if (telName && telName !== engName) {
      return `${engName} ${versePart} • ${telName} ${versePart}`;
    }
    return `${engName} ${versePart}`;
  }

  const raw = bookOrRef.trim();
  // Already has bilingual bullet or dot separator
  if (raw.includes('•') || raw.includes('·')) {
    return raw;
  }

  // Check if string matches "[Book] [Chapter]:[StartVerse][-EndVerse]"
  const match = raw.match(
    /^([1-3]?\s*[\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?)\s*(\d+)(?:[:.\s](\d+)(?:-(\d+))?)?$/u
  );
  if (!match) {
    return raw;
  }

  const bookPart = match[1]!.trim();
  const ch = parseInt(match[2]!, 10);
  const st = match[3] ? parseInt(match[3], 10) : undefined;
  const en = match[4] ? parseInt(match[4], 10) : undefined;

  const canonical = findBookTranslation(bookPart);
  if (!canonical) {
    return raw;
  }

  const engName = canonical.name;
  const telName = canonical.teluguName;
  const versePart =
    st !== undefined ? `${ch}:${st}${en && en > st ? `-${en}` : ''}` : `${ch}`;

  if (telName && telName !== engName) {
    return `${engName} ${versePart} • ${telName} ${versePart}`;
  }

  return `${engName} ${versePart}`;
}
