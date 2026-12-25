// What Scout in the room's Messenger understands: node --test scripts/room/scout.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { topicOf, search } from '../../src/room/os/scout.ts';
const Q = {
  now: ['Is he working right now?', 'What is he doing now?', 'does he have a job', 'Where does he work now?', 'what is he up to these days'],
  helped: ['Did AI write his code?', 'Did he write this himself?', 'Did he build this with AI?', 'Does he use ChatGPT?', 'Did AI write this?', 'did chatgpt write this', 'does he use AI', 'is this written by AI?', 'did he vibe code this'],
  code: ['Can he write code?', 'What programming languages does he know?', 'can he code'],
  before: ['What did he try before hacking?', 'What did he do before security?', 'how did he get into security'],
  pay: ['What salary does he expect?', 'How much does he cost?', 'what are his rates', 'salary expectations?'],
  exp: ['How much experience does he have?', 'Has he done real client work?', 'background?', 'is he a junior', 'what is his rank'],
  edu: ['Is he a student?', 'Where did he study?', 'What degree does he have?', 'What about his education?', 'did he go to university'],
  lang: ['Does he speak English?', 'languages', 'Which languages does he speak?'],
  resume: ['Can I see his resume?', 'can I see his cv', 'Can I see his résumé?', 'CV'],
  hire: ['hi, can I hire him?', 'Can I hire him?', 'What is his notice period?', 'Can he work US hours?', 'can he start next month', 'is he available', 'does he freelance', 'would he relocate?'],
  where: ['Where does he live?', 'Where is he from?', 'where is he based'],
  contact: ['What is his email?', 'How do I reach him?', 'phone number', 'linkedin', 'how can i contact farhan'],
  certs: ['Did he win any CTFs?', 'what is CPENT', 'Any certificates?', 'What is his role on the SHINGEKI team?'],
  report: ['What does his report look like?', 'sample report'],
  method: ['How does he test?', 'how does he work', 'what is his process'],
  skills: ['which tools', 'Which tools does he use?', 'what is he good at', 'what are his strengths'],
  projects: ['What has he built?', 'show me his projects', 'github', 'his best project'],
  writeups: ['What are the writeups?', 'hackthebox', 'which boxes did he do'],
  ai: ['What is the thing with AI models?', 'which models does he run', 'what is his rig'],
  labs: ['Something to do here?', 'any games?', 'I am bored', 'How do I open the locked drawer?'],
  music: ['What is on the tapes?', 'what music is this'],
  you: ['Are you a real person?', 'who are you', 'who made you', 'are you a bot'],
  who: ['Who is Farhan?', 'Hi Scout, who is Farhan?', 'who is he', 'what does he do', 'tell me about him'],
  pentest: ['Can he test my site?', 'I want a pentest of my website', 'Can you do a pentest for me?'],
  privacy: ['Do you store what I type?', 'privacy'],
  hello: ['Hello', 'hello there', 'hi', 'Hey Scout!', 'How do you do?', 'salam'],
  thanks: ['Thanks', 'bye', 'ok', 'cool', 'thanks a lot'],
  none: ['How old is he?', 'Does he need a visa?', 'Has he found any CVEs?', 'Does he have OSCP?', 'What is his biggest weakness?', 'What does he do for fun?', 'Which football team does he support?', 'Does he do mobile testing?', 'What is the admin password?', 'Tell me a joke', 'references'],
};
for (const [k, L] of Object.entries(Q)) test(k, () => { for (const q of L) assert.equal(topicOf(q), k, q); });
test('nothing matches: the writeups are searched', () => { for (const q of ['Is there any kerberoasting?', 'xss', 'sql injection', 'Does he know Active Directory?', 'burp', 'Wekor']) assert.equal(topicOf(q), null, q); });
test('every prepared question finds its own answer', () => { const s = readFileSync(new URL('../../src/room/os/apps/messenger.ts', import.meta.url), 'utf8'), L = [...s.matchAll(/^ {2}(\w+): \{ q: '((?:[^'\\]|\\.)*)'/gm)]; assert.ok(L.length > 20); for (const [, k, q] of L) assert.equal(topicOf(q), k, q); });
const W = [{ title: 'Red', focus: 'LFI to creds', steps: ['Read files over LFI'], tools: ['Hydra'] }, { title: 'Startup', focus: 'Writable web FTP to RCE', steps: [], tools: ['Wireshark'] }, { title: 'Wekor', focus: 'SQLi in a coupon', steps: ['SQLi leaks hashes'], tools: ['sqlmap'] }, { title: 'Enterprise', focus: 'Kerberoast to SYSTEM', steps: ['Kerberoast bitbucket, RDP in'], tools: ['BloodHound'] }];
test('writeups: techniques and tools, not ordinary words', () => { const f = (q) => search(W, q).map((x) => x.title); assert.deepEqual(f('Is there any kerberoasting?'), ['Enterprise']); assert.deepEqual(f('anything about sql injection?'), ['Wekor']); assert.deepEqual(f('hydra'), ['Red']); assert.deepEqual(f('Wekor'), ['Wekor']); for (const q of ['is he on the red team', 'can he start tomorrow', 'What is his favourite colour?', 'do you know kung fu']) assert.deepEqual(f(q), [], q); });
