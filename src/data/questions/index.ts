// The bundled question bank: one file per exam section, plus custom.json for
// your own questions (same format; see README → "Adding your own questions").

import { Question } from '../../lib/types';
import hard from './hard.json';
import more from './more.json';
import custom from './custom.json';
import s1 from './s1.json';
import s2 from './s2.json';
import s3 from './s3.json';
import s4 from './s4.json';
import s5 from './s5.json';
import s6 from './s6.json';
import { SCENARIOS } from './scenarios';

export const BUNDLED_QUESTIONS = [...s1, ...s2, ...s3, ...s4, ...s5, ...s6, ...hard, ...more, ...SCENARIOS, ...custom] as Question[];
