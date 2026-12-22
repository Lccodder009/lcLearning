import type { CefrLevel } from '../types/game';

export interface ArcadeWave {
  id: string;
  level: CefrLevel;
  clueEn: string;
  clueKh: string;
  listenWord?: string;
  answer: string;
  distractors: [string, string, string];
}

export const ARCADE_WAVES: ArcadeWave[] = [
  // A1 (11 waves)
  { id: 'aw-a1-1', level: 'A1', clueEn: 'Means: "ខ្ចី"', clueKh: 'រើសពាក្យអង់គ្លេសមានន័យថា "ខ្ចី"', listenWord: 'Borrow', answer: 'Borrow', distractors: ['Quiet', 'Ticket', 'Hungry'] },
  { id: 'aw-a1-2', level: 'A1', clueEn: 'They ___ happy students.', clueKh: 'បំពេញប្រយោគ៖ They ___ happy students.', answer: 'are', distractors: ['is', 'am', 'be'] },
  { id: 'aw-a1-3', level: 'A1', clueEn: 'Means: "សំបុត្រ"', clueKh: 'បាញ់ពាក្យ "សំបុត្រ"', listenWord: 'Ticket', answer: 'Ticket', distractors: ['Wallet', 'Dinner', 'Bottle'] },
  { id: 'aw-a1-4', level: 'A1', clueEn: 'Opposite of: "HOT"', clueKh: 'ផ្ទុយពីពាក្យ "HOT" (ក្តៅ)', listenWord: 'Hot', answer: 'Cold', distractors: ['Big', 'Fast', 'Tall'] },
  { id: 'aw-a1-5', level: 'A1', clueEn: 'Class starts ___ 8:30 AM.', clueKh: 'ម៉ោងជាក់លាក់ប្រើពាក្យមួយណា?', answer: 'at', distractors: ['in', 'on', 'by'] },
  { id: 'aw-a1-6', level: 'A1', clueEn: 'He ___ to school by bus.', clueKh: 'ប្រយោគបច្ចុប្បន្នជាមួយ He', answer: 'goes', distractors: ['go', 'going', 'gone'] },
  { id: 'aw-a1-7', level: 'A1', clueEn: 'Means: "ថោក"', clueKh: 'ពាក្យអង់គ្លេសមានន័យថា "ថោក"', listenWord: 'Cheap', answer: 'Cheap', distractors: ['Heavy', 'Loud', 'Round'] },
  { id: 'aw-a1-8', level: 'A1', clueEn: 'There ___ three chairs.', clueKh: 'នាមពហុវចនៈប្រើពាក្យណា?', answer: 'are', distractors: ['is', 'am', 'has'] },
  { id: 'aw-a1-9', level: 'A1', clueEn: 'Means: "ឃ្លាន"', clueKh: 'បាញ់ពាក្យ "ឃ្លាន"', listenWord: 'Hungry', answer: 'Hungry', distractors: ['Sleepy', 'Angry', 'Lucky'] },
  { id: 'aw-a1-10', level: 'A1', clueEn: 'Look! It ___ right now.', clueKh: 'កំពុងកើតឡើងឥឡូវនេះ', answer: 'is raining', distractors: ['rains', 'rained', 'rain'] },
  { id: 'aw-a1-11', level: 'A1', clueEn: 'She can ___ fast.', clueKh: 'ក្រោយ "can" ប្រើទម្រង់ណា?', answer: 'swim', distractors: ['swims', 'swam', 'swimming'] },

  // A2 (10 waves)
  { id: 'aw-a2-1', level: 'A2', clueEn: 'Past tense of "BUY"', clueKh: 'អតីតកាលរបស់កិរិយាស័ព្ទ "BUY"', listenWord: 'Buy', answer: 'Bought', distractors: ['Buyed', 'Buys', 'Buying'] },
  { id: 'aw-a2-2', level: 'A2', clueEn: 'Train is ___ than a bus.', clueKh: 'រថភ្លើង ___ ជាងឡានក្រុង', answer: 'faster', distractors: ['fast', 'fastest', 'more fast'] },
  { id: 'aw-a2-3', level: 'A2', clueEn: 'Means: "វ៉ាលី / កាបូបធ្វើដំណើរ"', clueKh: 'បាញ់ពាក្យអង់គ្លេស "វ៉ាលី"', answer: 'Luggage', distractors: ['Passport', 'Ticket', 'Flight'] },
  { id: 'aw-a2-4', level: 'A2', clueEn: 'We are going to ___ Kampot.', clueKh: 'ក្រោយ going to ប្រើទម្រង់ណា?', answer: 'visit', distractors: ['visited', 'visiting', 'visits'] },
  { id: 'aw-a2-5', level: 'A2', clueEn: 'Means: "យឺតពេលកំណត់"', clueKh: 'ជើងហោះហើរយឺតពេលកំណត់', answer: 'Delayed', distractors: ['Arrived', 'Booked', 'Packed'] },
  { id: 'aw-a2-6', level: 'A2', clueEn: 'Past tense of "WRITE"', clueKh: 'អតីតកាលរបស់ "WRITE"', listenWord: 'Write', answer: 'Wrote', distractors: ['Writed', 'Writes', 'Writing'] },
  { id: 'aw-a2-7', level: 'A2', clueEn: 'How ___ traffic is there?', clueKh: 'នាមរាប់មិនបានប្រើពាក្យណា?', answer: 'much', distractors: ['many', 'few', 'some'] },
  { id: 'aw-a2-8', level: 'A2', clueEn: 'Means: "ឈឺក្បាល"', clueKh: 'ពាក្យអង់គ្លេស "ឈឺក្បាល"', listenWord: 'Headache', answer: 'Headache', distractors: ['Fever', 'Cough', 'Medicine'] },
  { id: 'aw-a2-9', level: 'A2', clueEn: 'I ___ when the light went out.', clueKh: 'កំពុងធ្វើអតីតកាល', answer: 'was cooking', distractors: ['cooked', 'cook', 'am cooking'] },
  { id: 'aw-a2-10', level: 'A2', clueEn: 'You ___ rest tonight.', clueKh: 'ផ្ដល់ដំបូន្មានដោយគួរសម', answer: 'should', distractors: ['did', 'are', 'have'] },

  // B1 (10 waves)
  { id: 'aw-b1-1', level: 'B1', clueEn: '"Put off" means:', clueKh: 'Phrasal verb "Put off" មានន័យថា?', listenWord: 'Put off', answer: 'Postpone', distractors: ['Cancel', 'Hurry', 'Accept'] },
  { id: 'aw-b1-2', level: 'B1', clueEn: 'If I were you, I ___ apply.', clueKh: 'លក្ខខណ្ឌទី២៖ If I were you...', answer: 'would', distractors: ['will', 'am', 'did'] },
  { id: 'aw-b1-3', level: 'B1', clueEn: 'She lived here ___ 2021.', clueKh: 'ឆ្នាំចាប់ផ្តើមប្រើពាក្យមួយណា?', answer: 'since', distractors: ['for', 'from', 'ago'] },
  { id: 'aw-b1-4', level: 'B1', clueEn: '"Figure out" means:', clueKh: 'អត្ថន័យនៃ "Figure out"', listenWord: 'Figure out', answer: 'Solve', distractors: ['Forget', 'Ignore', 'Quit'] },
  { id: 'aw-b1-5', level: 'B1', clueEn: '"Turn down" an offer:', clueKh: 'អត្ថន័យ "Turn down"', answer: 'Reject', distractors: ['Agree', 'Repeat', 'Borrow'] },
  { id: 'aw-b1-6', level: 'B1', clueEn: 'The cafe ___ we first met.', clueKh: 'Relative pronoun សម្រាប់ទីកន្លែង', answer: 'where', distractors: ['who', 'which', 'whose'] },
  { id: 'aw-b1-7', level: 'B1', clueEn: 'She enjoys ___ music.', clueKh: 'ក្រោយ enjoy ប្រើទម្រង់ណា?', answer: 'listening to', distractors: ['listen', 'to listen', 'listened'] },
  { id: 'aw-b1-8', level: 'B1', clueEn: '___ it rained, we played.', clueKh: 'ពាក្យតភ្ជាប់ផ្ទុយគ្នា', answer: 'Although', distractors: ['Because', 'So', 'Therefore'] },
  { id: 'aw-b1-9', level: 'B1', clueEn: 'We decided ___ the club.', clueKh: 'ក្រោយ decide ប្រើ to + V1', answer: 'to join', distractors: ['joining', 'join', 'joined'] },
  { id: 'aw-b1-10', level: 'B1', clueEn: 'Look forward to ___ you.', clueKh: 'ក្រោយ look forward to ប្រើ V-ing', answer: 'seeing', distractors: ['see', 'saw', 'seen'] },

  // B2 (10 waves)
  { id: 'aw-b2-1', level: 'B2', clueEn: 'Idiom: "Break the ice"', clueKh: 'ន័យធៀបរបស់ "Break the ice"', answer: 'Ease tension', distractors: ['Feel cold', 'Get angry', 'Leave early'] },
  { id: 'aw-b2-2', level: 'B2', clueEn: 'He is capable ___ leading.', clueKh: 'Preposition ក្រោយ "capable"', answer: 'of', distractors: ['to', 'for', 'with'] },
  { id: 'aw-b2-3', level: 'B2', clueEn: 'Synonym of: "Nevertheless"', clueKh: 'ពាក្យន័យដូច "Nevertheless"', answer: 'However', distractors: ['Because', 'Therefore', 'Before'] },
  { id: 'aw-b2-4', level: 'B2', clueEn: 'The news was ___ yesterday.', clueKh: 'Passive voice: was + V3', answer: 'announced', distractors: ['announce', 'announcing', 'announces'] },
  { id: 'aw-b2-5', level: 'B2', clueEn: 'Not only ___ the cost...', clueKh: 'រចនាសម្ព័ន្ធបញ្ច្រាស Not only', answer: 'did she cut', distractors: ['she cut', 'she did cut', 'cut she'] },
  { id: 'aw-b2-6', level: 'B2', clueEn: 'I wish I ___ harder before.', clueKh: 'ការសោកស្តាយអតីតកាល', answer: 'had studied', distractors: ['studied', 'study', 'will study'] },
  { id: 'aw-b2-7', level: 'B2', clueEn: 'Opposite of: "Patient"', clueKh: 'បុព្វបទផ្ទុយរបស់ "Patient"', answer: 'Impatient', distractors: ['Unpatient', 'Inpatient', 'Irpatient'] },
  { id: 'aw-b2-8', level: 'B2', clueEn: '___ a fair compromise.', clueKh: 'Collocation ជាមួយ compromise', answer: 'Reach', distractors: ['Do', 'Take', 'Put'] },
  { id: 'aw-b2-9', level: 'B2', clueEn: 'She answered ___.', clueKh: 'គុណកិរិយា (adverb)', answer: 'confidently', distractors: ['confident', 'confidence', 'confide'] },
  { id: 'aw-b2-10', level: 'B2', clueEn: 'Idiom: "Bite the bullet"', clueKh: 'ន័យធៀបរបស់ "Bite the bullet"', answer: 'Be brave', distractors: ['Eat fast', 'Give up', 'Run away'] },

  // C1 (10 waves)
  { id: 'aw-c1-1', level: 'C1', clueEn: 'Formal word for "Make worse"', clueKh: 'ពាក្យ C1 មានន័យថាធ្វើឲ្យធ្ងន់ធ្ងរឡើង', answer: 'Exacerbate', distractors: ['Mitigate', 'Elucidate', 'Corroborate'] },
  { id: 'aw-c1-2', level: 'C1', clueEn: 'Formal word for "Confirm"', clueKh: 'ពាក្យ C1 បញ្ជាក់ថាជាការពិត', answer: 'Corroborate', distractors: ['Refute', 'Waver', 'Imply'] },
  { id: 'aw-c1-3', level: 'C1', clueEn: 'Cast serious doubt ___ it.', clueKh: 'Collocation: cast doubt ___', answer: 'on', distractors: ['against', 'over', 'to'] },
  { id: 'aw-c1-4', level: 'C1', clueEn: 'Formal word for "Make clear"', clueKh: 'ពាក្យ C1 បកស្រាយឲ្យច្បាស់', answer: 'Elucidate', distractors: ['Obscure', 'Defer', 'Hamper'] },
  { id: 'aw-c1-5', level: 'C1', clueEn: 'Insisted that he ___ now.', clueKh: 'Subjunctive mood ក្រោយ insisted', answer: 'resign', distractors: ['resigns', 'resigned', 'resigning'] },
  { id: 'aw-c1-6', level: 'C1', clueEn: 'Consistent ___ earlier data.', clueKh: 'Collocation: consistent ___', answer: 'with', distractors: ['to', 'of', 'at'] },
  { id: 'aw-c1-7', level: 'C1', clueEn: 'Means: "Reduce severity"', clueKh: 'ពាក្យ C1 កាត់បន្ថយភាពធ្ងន់ធ្ងរ', answer: 'Mitigate', distractors: ['Worsen', 'Provoke', 'Prolong'] },
  { id: 'aw-c1-8', level: 'C1', clueEn: 'Scarcely had it begun ___...', clueKh: 'Scarcely ផ្គូជាមួយពាក្យណា?', answer: 'when', distractors: ['than', 'then', 'that'] },
  { id: 'aw-c1-9', level: 'C1', clueEn: 'Means: "Claimed without proof"', clueKh: 'ពាក្យ hedging កម្រិត C1', answer: 'Allegedly', distractors: ['Certainly', 'Rarely', 'Boldly'] },
  { id: 'aw-c1-10', level: 'C1', clueEn: 'Under no circumstances ___ go.', clueKh: 'Inversion កម្រិត C1', answer: 'should you', distractors: ['you should', 'you must', 'go you'] },

  // C2 (10 waves)
  { id: 'aw-c2-1', level: 'C2', clueEn: 'Using remarkably few words', clueKh: 'និយាយខ្លី ខ្លឹម មានន័យ', answer: 'Laconic', distractors: ['Verbose', 'Ephemeral', 'Flippant'] },
  { id: 'aw-c2-2', level: 'C2', clueEn: 'Lasting a very short time', clueKh: 'ស្ថិតស្ថេរតែមួយភ្លែត', answer: 'Ephemeral', distractors: ['Perennial', 'Stoic', 'Terse'] },
  { id: 'aw-c2-3', level: 'C2', clueEn: 'Meaning: "Unbiased / neutral"', clueKh: 'ពាក្យមិនលម្អៀង អព្យាក្រឹត', answer: 'Disinterested', distractors: ['Uninterested', 'Apathetic', 'Partial'] },
  { id: 'aw-c2-4', level: 'C2', clueEn: 'Calmly suppressing debate', clueKh: 'ពាក្យ C2 ធ្វើឲ្យស្ងប់ស្ងាត់', answer: 'Quelling', distractors: ['Fomenting', 'Abetting', 'Instigating'] },
  { id: 'aw-c2-5', level: 'C2', clueEn: 'No sooner had it ended ___', clueKh: 'No sooner ផ្គូជាមួយពាក្យណា?', answer: 'than', distractors: ['when', 'then', 'that'] },
  { id: 'aw-c2-6', level: 'C2', clueEn: 'Seemingly everywhere at once', clueKh: 'មានវត្តមានគ្រប់ទីកន្លែង', answer: 'Ubiquitous', distractors: ['Scarce', 'Fleeting', 'Fragile'] },
  { id: 'aw-c2-7', level: 'C2', clueEn: 'Unable to be shaken or upset', clueKh: 'ស្ងប់ស្ងាត់ មិនញាប់ញ័រ', answer: 'Imperturbable', distractors: ['Irascible', 'Capricious', 'Querulous'] },
  { id: 'aw-c2-8', level: 'C2', clueEn: 'Quietly and deeply harmful', clueKh: 'បង្កគ្រោះថ្នាក់យ៉ាងស្ងាត់ៗ', answer: 'Pernicious', distractors: ['Benign', 'Lucid', 'Candid'] },
  { id: 'aw-c2-9', level: 'C2', clueEn: 'Verb: "impact / influence"', clueKh: 'កិរិយាស័ព្ទមានន័យថាប៉ះពាល់', answer: 'affect', distractors: ['effect', 'reflect', 'inflict'] },
  { id: 'aw-c2-10', level: 'C2', clueEn: 'Meaning: "Existing in practice"', clueKh: 'ឃ្លាឡាតាំង C2', answer: 'De facto', distractors: ['Ad hoc', 'Caveat', 'Status quo'] },
];
