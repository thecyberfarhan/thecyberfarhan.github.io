// What Scout understands. Only patterns and order, no page needed, so scripts/room/scout.test.mjs can try real questions on it.
// Whole words everywhere: "right" once contained "rig", and Scout talked about graphics cards.
const w = (s: string) => new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${s})(?=$|[^\\p{L}\\p{N}])`, 'iu');
/** things people ask that the site says nothing about: an honest "not on my list" */
const NONE = w("cves?|oscp|oswe|ceh|visas?|sponsor(ship)?|citizen(ship)?|age|how old|born|birthday|married|wife|girlfriend|religion|politics|weakness(es)?|references?|for fun|hobb(y|ies)|football|cricket|team does he support|mobile (app )?(test(ing|s)?|security|pentest(ing)?)|password|joke|passport");
const K: [string, RegExp][] = [
  ['privacy', w("privacy|private data|store (what|my|this|anything)|(do|does|are) .*(store|save|record|track|log|read) (what|my|me|this).*|tracking|gdpr")],
  ['helped', w("(did|does|do|was|were|is|has|with|used?|uses|using|by) .*(ai|chatgpt|gpt|claude|copilot|llm)( .*)?(write|wrote|written|make|made|build|built|help|helped|do|did|code|coded|generate|generated).*|(write|wrote|written|make|made|build|built|code|coded|generated?|do|done) .*(ai|chatgpt|gpt|claude|copilot|himself|on his own|by himself|vibe)|(use|uses|using) (ai|chatgpt|gpt|claude|copilot)( .*)?|vibe ?cod(e|ed|er|ing)|himself")],
  ['you', w("are you|who (made|built|are) you|what are you|you (real|human|a bot|a person|an ai)|your name|bot|robot|chatbot")],
  ['pay', w("salary|salaries|pay|paid|wages?|(day|hourly|daily) rate|rates?|costs?|how much (does|do|is|would|will) (he|it|a|this)( .*)?|price|pricing|expensive|budget|compensation|expectations?")],
  ['pentest', w("(pen ?test|test|audit|assess(ment)?|check|hack|security (test|review)) .*(for (me|us)|my|our)( .*)?|(need|want|book|order) an? (pen ?test|audit|assessment|security (test|review)).*")],
  ['resume', w("r[eé]sum[eé]s?|cv|curriculum")],
  ['edu', w("educat(ion|ed)|stud(y|ied|ies|ying|ent)|degrees?|universit(y|ies)|college|school|bachelors?|bachelor's|graduat(e|ed|ion)")],
  ['code', w("(can|does|could) he (write |do )?(code|coding|program|script|scripts|scripting)( .*)?|coding|programming( languages?)?|programmer|developer")],
  ['lang', w("languages?|english|urdu|speaks?|fluent")],
  ['before', w("(before|until) (hacking|security|this|that|pen ?testing|cyber ?security)|what (else )?did he try|how did he (start|begin|get (into|started)).*|(his )?(story|journey)|why (security|hacking|pen ?testing)")],
  ['hire', w("hire|hiring|recruit(er|ing|ment)?|availab(le|ility)|full[ -]?time|part[ -]?time|freelanc(e|er|ing)|contract(or)?|relocat(e|ion|ing)|remote(ly)?|on[ -]?site|notice( period)?|start (work|working|date|next|on|in|immediately|tomorrow|soon|monday).*|(us|uk|eu|working|office|night|business) hours|time ?zones?|open to work|shifts?")],
  ['exp', w("experiences?|experienced|background|rank(ed|ing)?|top \\d+ ?%?|worked|years|junior|senior|career|compan(y|ies)|clients?( work)?|employers?|track record")],
  ['certs', w("cert(s|ificates?|ifications?|ified)?|cpent|ctfs?|shingeki|won|win|awards?|prizes?|qualif(ied|ications?)|competitions?")],
  ['report', w("reports?|deliverables?|deliver|sample|example")],
  ['contact', w("contact|e-?mail|mail|reach|linkedin|phone|number|write to (him|farhan)|message|talk to (him|farhan)|call (him|farhan)|get in touch|whatsapp|discord|address")],
  ['now', w("where (does|is) he work(ing)?( now)?")],
  ['where', w("where|location|located|based|country|city|lives?")],
  ['now', w("now|right now|currently|at the moment|these days|intern|internship|working|employed|jobs?|today|latest|lately|up to")],
  ['writeups', w("write[- ]?ups?|box(es)?|hack ?the ?box|try ?hack ?me|htb|thm|machines?|rooms?")],
  ['method', w("how (does|do|would) he (test|work|start|approach|hack).*|method(s|ology)?|process|approach|steps")],
  ['skills', w("skills?|good at|best at|speciali[sz](e|es|ed|ation|ty)|(which|what) tools|tools does he.*|tool ?set|stack|know(s)? best|strengths?|strong(est)?")],
  ['projects', w("projects?|built|builds?|build|made|git ?hub|forks?|tools?|repos?|repository|portfolio|open ?source")],
  ['music', w("music|tapes?|songs?|cassettes?|listens?|listening|radio|nusrat|playlist")],
  ['labs', w("labs?|games?|bored|something to do|to do here|do here|secrets?|hidden|easter eggs?|locked drawer|drawers?|padlock|challenge")],
  ['ai', w("ai|models?|llms?|gpu|graphics card|local models?|rig|machine learning|model bench")],
  ['who', w("who('s| is)?( .*)?(farhan|he|him|this|hussain)( .*)?|about (him|farhan)|tell me about (him|farhan|yourself)|what (does|is) (he|farhan)( do)?|introduce( .*)?|farhan( hussain)?|role")],
  ['thanks', w("thanks?|thank you|thx|bye|goodbye|see you|cool|nice|great|awesome|perfect|ok|okay|good")],
];
const GREET = /^\s*(hi+|hey+|hello|hallo|salam|salaam|assalam(u|o)?[ -]?(o |u )?alaikum|hola|yo|good (morning|evening|afternoon|day)|greetings)\b[\s,.!]*/i, NAME = /^\s*(there|scout)\b[\s,.!:]*|[\s,]+scout\s*(?=[.!?]*$)/i, POLITE = w("how do you do|how are you( doing)?( today)?|how's it going|what's up");
/** the question without "Hi Scout," in front of it */
export const strip = (t: string) => { let s = t.trim(); for (let i = 0; i < 3; i++) s = s.replace(GREET, '').replace(NAME, ''); return s.trim(); };
/** a topic, 'none' for what the site knows nothing about, or null when nothing matched (then the writeups are searched) */
export function topicOf(t: string): string | null { const s = strip(t).replace(/[’‘]/g, "'"); if (!s.replace(/[^\p{L}\p{N}]/gu, '')) return t.trim() ? 'hello' : null; if (POLITE.test(s)) return 'hello'; if (NONE.test(s)) return 'none'; for (const [k, r] of K) if (r.test(s)) { if (k === 'thanks' && s.split(/\s+/).length > 3) continue; return k; } return null; }
const SMALL = new Set('a an and any are about at be been can could did do does done ever find for found from get gets give got had has have he her here him his how i in is it its know knows like many me more most much my need new next of off on one or our please show some something anything tell than that the their them then there these they this to too try tried up us use used uses using want was way we were what when where which who why will with work works would you your farhan scout attack attacks hack hacks hacked hacking technique techniques vulnerability vulnerabilities bug bugs exploit exploits exploited good best'.split(' '));
/** the words of a question that could name a technique or a tool */
export const terms = (t: string) => (strip(t).toLowerCase().match(/[a-z0-9][a-z0-9+.#-]*[a-z0-9]|[a-z0-9]/g) ?? []).filter((x) => x.length > 1 && !SMALL.has(x)).map((x) => (x.length > 6 ? x.replace(/(ing|ion|s)$/, '') : x));
export interface Findable { title: string; focus?: string; steps?: string[]; tools: string[] }
/** every word has to be in the techniques, tools or focus of a writeup. A title only counts when it is written as one: many boxes are called Red, Team or Blog */
export function search<T extends Findable>(L: T[], t: string): T[] { const s = strip(t).replace(/[?!.]+$/, ''), named = L.filter((x) => s.toLowerCase() === x.title.toLowerCase() || (x.title.length > 2 && new RegExp(`\\s${x.title.replace(/[^\w ]/g, '.')}($|\\W)`).test(s))); const T1 = terms(t); if (!T1.length) return named; const hit = L.filter((x) => { const q = `${x.focus ?? ''} ${(x.steps ?? []).join(' ')} ${x.tools.join(' ')}`.toLowerCase().replace(/sqli\b/g, 'sqli sql injection').replace(/\bprivesc\b/g, 'privesc privilege escalation').replace(/kerbero(?!s)\w*|as-rep/g, '$& kerberos'); return T1.every((y) => new RegExp(`(^|[^a-z0-9])${y.replace(/[.+#-]/g, '\\$&')}`).test(q)); }); return [...new Set([...named, ...hit])]; }
