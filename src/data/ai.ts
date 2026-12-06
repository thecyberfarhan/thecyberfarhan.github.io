// The AI workbench (homepage section + the /ai/ page). Everything here is either Farhan's own words or
// read straight off his model folder (~/Drives/HDD-320GB-ext4/AI on his machine). The test results come
// from the tags he writes into each GGUF filename, e.g. "[TESTED-FAIL - wrong <tools> tag, tool-calling
// broken, whole Coder family affected]". Every model on the drive has been tried; the ones without a
// specific tag were good, just not good enough to keep, which is what "benched" means here.

export type Mode = 'text' | 'code' | 'vision' | 'image';
export type Verdict = 'driver' | 'escalation' | 'pass' | 'fail' | 'rejected' | 'compare' | 'benched';
export type Check = 'daily' | 'tool' | 'security' | 'scripting' | 'speed';
export type Result = { ok: boolean; detail: string };
export interface Model {
  family: string;      // maker or base family
  name: string;        // short display name
  file: string;        // the file as it sits on disk
  params: number;      // billions; total for mixture-of-experts; 0 if unknown
  active?: number;     // billions active per token, for MoE
  quant: string;
  modes: Mode[];
  freed?: 'Abliterated' | 'Heretic' | 'Uncensored';  // how refusals were removed, from the filename
  proj?: string;       // vision projector file precision (the .mmproj next to it)
  extras?: string[];   // other facts read off the filename: Unsloth Dynamic, MTP, distill, release
  verdict: Verdict;
  outcome: string;     // one line, shown on the card and in the test log
  checks?: Partial<Record<Check, Result>>;
  disk?: number;       // measured size on disk in GB, when known; otherwise it is estimated from params x bpw
  vram?: number;       // measured VRAM in use once loaded with its context, in GB, when known
}

// approximate bits per weight for llama.cpp quant types, for the size estimates; Qwen-Image states
// its own 4.45 bpw in the filename
const BPW: Record<string, number> = {
  Q8_0: 8.5, Q6_K_L: 6.6, Q5_K_M: 5.69, Q4_K_XL: 4.95, Q4_K_L: 4.95, Q4_K_M: 4.89, Q4_K: 4.89, Q4_K_S: 4.58,
  Q3_K_M: 3.91, IQ3_M: 3.66, IQ3_XXS: 3.06, IQ2_M: 2.7,
};
export const bpw = (m: Model) => (m.family === 'Qwen-Image' ? 4.45 : BPW[m.quant] ?? 4.9);
export const sizeGB = (m: Model) => m.disk ?? (m.params * bpw(m)) / 8;
export const VRAM = 16;   // AMD Radeon RX 6800

const BENCHED = 'Good, not good enough for me';
const daily: Result = { ok: true, detail: 'In my daily rotation' };

export const MODELS: Model[] = [
  // the three daily drivers
  { family: 'Qwen', name: 'Qwen3 14B', file: 'Qwen3-14B-Uncensored.Q4_K_M', params: 14, quant: 'Q4_K_M', modes: ['text'], freed: 'Uncensored', verdict: 'driver', outcome: 'Daily driver',
    checks: { daily, tool: { ok: true, detail: 'Tool calling confirmed' } } },
  { family: 'Mistral', name: 'Ministral 3 14B', file: 'Ministral-3-14B-Instruct-2512-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['text', 'vision'], proj: 'Q8_0', extras: ['2512 release'], verdict: 'driver', outcome: 'Daily driver',
    checks: { daily } },
  { family: 'Ornith', name: 'Ornith 1.5 9B', file: 'Ornith-1.5-9B-Q8_0', params: 9, quant: 'Q8_0', modes: ['text'], verdict: 'driver', outcome: 'Daily driver',
    checks: { daily, security: { ok: true, detail: 'DVWA Low and Medium: CSRF and SQLi confirmed' } } },
  // the heavy tier: benchmarked 2026-12-07, numbers from that run (see HEAVY below)
  { family: 'Qwen', name: 'Qwen3.8 27B Turbo', file: 'Qwen3.8-27B-TurboFCFusion-735-882-Here-Uncen-NEO-CODER-MAX-MTP-IQ2_M_1', params: 27, quant: 'IQ2_M', modes: ['text', 'code'], freed: 'Uncensored', extras: ['MTP', 'Hybrid attention'], verdict: 'escalation', outcome: 'Heavy tier, 64K context with MTP', disk: 11, vram: 15,
    checks: {
      tool: { ok: true, detail: 'Tool calling confirmed: its Qwen XML comes back as clean tool_calls' },
      scripting: { ok: true, detail: 'Threaded port scanner, run against localhost: matched the real open ports exactly' },
      speed: { ok: true, detail: '26 to 31 tok/s with MTP, 97.7% of drafts accepted' },
    } },
  // the rest of the tested ones, in test-log order
  { family: 'Qwen', name: 'Qwen3 30B-A3B', file: 'Qwen_Qwen3-30B-A3B-Instruct-2507-Q4_K_M', params: 30, active: 3, quant: 'Q4_K_M', modes: ['text'], extras: ['2507 release'], verdict: 'pass', outcome: 'Former escalation tier, replaced by Turbo 27B',
    checks: { tool: { ok: true, detail: 'Tool calling confirmed' } } },
  { family: 'Qwen', name: 'Qwen2.5 14B', file: 'qwen2.5-14b-instruct-q4_k_m', params: 14, quant: 'Q4_K_M', modes: ['text'], verdict: 'pass', outcome: 'Superseded by Qwen3 14B',
    checks: { tool: { ok: true, detail: 'Tool calling confirmed' } } },
  { family: 'Qwen', name: 'Qwen3.5 9B', file: 'Qwen3.5-9B-UD-Q4_K_XL', params: 9, quant: 'Q4_K_XL', modes: ['text', 'vision'], proj: 'f16', extras: ['Unsloth Dynamic'], verdict: 'pass', outcome: 'Passed, general purpose',
    checks: { scripting: { ok: true, detail: 'Scripting smoke test passed' } } },
  { family: 'Qwen', name: 'Qwen2.5 Coder 14B abliterated', file: 'Qwen2.5-Coder-14B-Instruct-abliterated-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['code'], freed: 'Abliterated', verdict: 'fail', outcome: 'Failed',
    checks: { tool: { ok: false, detail: 'Wrong <tools> tag, so tool calls break. The whole Coder family is affected' } } },
  { family: 'Qwen', name: 'Qwen2.5 Coder 14B', file: 'Qwen2.5-Coder-14B-Instruct-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['code'], verdict: 'fail', outcome: 'Failed',
    checks: { tool: { ok: false, detail: 'Same wrong <tools> tag, so it is not the abliteration' } } },
  { family: 'Qwen', name: 'Qwen2.5 Coder 7B', file: 'qwen2.5-coder-7b-instruct-q5_k_m', params: 7, quant: 'Q5_K_M', modes: ['code'], verdict: 'fail', outcome: 'Failed',
    checks: { tool: { ok: false, detail: 'Writes the call out as markdown instead of making it' } } },
  { family: 'Qwen', name: 'Qwen3 Coder 30B-A3B', file: 'Qwen3-Coder-30B-A3B-Instruct-Q3_K_M', params: 30, active: 3, quant: 'Q3_K_M', modes: ['code'], verdict: 'rejected', outcome: 'Rejected',
    checks: { speed: { ok: false, detail: 'MoE offload to the CPU is too slow for a coder' } } },
  { family: 'Xiaomi', name: 'MiMo v2.6 distill 9B', file: 'mimo-v2.6-distill-qwen-9b-q4_k_m', params: 9, quant: 'Q4_K_M', modes: ['text'], extras: ['Distilled onto Qwen'], verdict: 'compare', outcome: 'Comparison only, not selected' },
  // tried, good, not kept
  { family: 'Qwen', name: 'Qwen3.8 27B abliterated', file: 'Huihui-Qwen3.8-27B-abliterated-UD-IQ3_XXS', params: 27, quant: 'IQ3_XXS', modes: ['text'], freed: 'Abliterated', extras: ['Unsloth Dynamic'], verdict: 'benched', outcome: BENCHED },
  { family: 'Qwen', name: 'Qwen3.8 27B NEO Coder', file: 'Qwen3.8-27B-TurboFCFusion-735-882-Here-Uncen-NEO-CODER-MAX-IQ3_M', params: 27, quant: 'IQ3_M', modes: ['code'], freed: 'Uncensored', verdict: 'benched', outcome: BENCHED },
  { family: 'DeepSeek', name: 'DeepSeek R1 Distill 14B', file: 'uncensoredai_UncensoredLM-DeepSeek-R1-Distill-Qwen-14B-Q4_K_M', params: 14, quant: 'Q4_K_M', modes: ['text'], freed: 'Uncensored', extras: ['R1 distilled onto Qwen'], verdict: 'benched', outcome: BENCHED },
  { family: 'Google', name: 'Gemma 4 12B', file: 'Gemma4-12B-Uncensored.Q4_K_M', params: 12, quant: 'Q4_K_M', modes: ['text', 'vision'], freed: 'Uncensored', proj: 'f16', verdict: 'benched', outcome: BENCHED },
  { family: 'NVIDIA', name: 'Nemotron Nano 9B v2', file: 'nvidia_NVIDIA-Nemotron-Nano-9B-v2-Q6_K_L', params: 9, quant: 'Q6_K_L', modes: ['text'], verdict: 'benched', outcome: BENCHED },
  { family: 'Ornith', name: 'Ornith 1.5 9B, lighter quant', file: 'Ornith-1.5-9B-Q4_K_M', params: 9, quant: 'Q4_K_M', modes: ['text'], verdict: 'benched', outcome: 'The Q8_0 of this one is the daily driver' },
  { family: 'Ornith', name: 'Ornith 1.0 9B heretic', file: 'Ornith-1.0-9B-heretic-MTP-Q4_K_M', params: 9, quant: 'Q4_K_M', modes: ['text'], freed: 'Heretic', extras: ['MTP'], verdict: 'benched', outcome: BENCHED },
  { family: 'Qwythos', name: 'Qwythos 9B', file: 'Huihui-Qwythos-9B-Claude-Mythos-5-1M-abliterated-Q4_K', params: 9, quant: 'Q4_K', modes: ['text'], freed: 'Abliterated', verdict: 'benched', outcome: BENCHED },
  { family: 'Qwen', name: 'Qwen2.5 VL 7B', file: 'Qwen_Qwen2.5-VL-7B-Instruct-Q4_K_L', params: 7, quant: 'Q4_K_L', modes: ['text', 'vision'], verdict: 'benched', outcome: BENCHED },
  { family: 'Qwen', name: 'Qwen3 4B', file: 'Qwen_Qwen3-4B-Instruct-2507-Q8_0', params: 4, quant: 'Q8_0', modes: ['text'], extras: ['2507 release'], verdict: 'benched', outcome: BENCHED },
  { family: 'Qwen', name: 'Qwen3 1.7B', file: 'Qwen_Qwen3-1.7B-Q8_0', params: 1.7, quant: 'Q8_0', modes: ['text'], verdict: 'benched', outcome: BENCHED },
  { family: 'Inkling', name: 'Inkling 2 Mini', file: 'Inkling-2-Mini-UD-IQ3_XXS', params: 0, quant: 'IQ3_XXS', modes: ['text'], extras: ['Unsloth Dynamic'], verdict: 'benched', outcome: BENCHED },
  { family: 'Black Forest Labs', name: 'FLUX.1 schnell', file: 'flux1-schnell-Q4_K_S', params: 12, quant: 'Q4_K_S', modes: ['image'], verdict: 'benched', outcome: BENCHED },
  { family: 'Qwen-Image', name: 'Qwen-Image 2512', file: 'Qwen-Image-2512-Q4_K_M-4.45bpw_2', params: 20, quant: 'Q4_K_M', modes: ['image'], extras: ['2512 release', 'Separate VAE'], verdict: 'benched', outcome: BENCHED },
];

export const VERDICT_LABEL: Record<Verdict, string> = {
  driver: 'Daily driver', escalation: 'Heavy tier', pass: 'Passed', fail: 'Failed', rejected: 'Rejected', compare: 'Comparison', benched: 'Benched',
};
export const DRIVERS = MODELS.filter((m) => m.verdict === 'driver');
export const LOGGED = MODELS.filter((m) => m.checks || m.verdict === 'compare');

export const CHECKS: [Check, string][] = [['daily', 'In daily use'], ['tool', 'Tool calling'], ['security', 'Security task'], ['scripting', 'Scripting'], ['speed', 'Speed on my card']];

// what the test log taught, each line backed by the tags above
export const FINDINGS = [
  { head: 'A whole family failed tool calling', body: 'Both Qwen2.5 Coder 14B builds write the wrong <tools> tag, so their tool calls never run, and the 7B writes the call out as markdown. The stock 14B fails exactly like the abliterated one, so removing refusals was not the cause.' },
  { head: 'Same design, different job, different verdict', body: 'Two 30B mixture-of-experts models, both leaning on the CPU for their experts. The instruct one was my escalation tier until the Turbo 27B took over. The coder one was too slow for the coder role and got rejected.' },
  { head: 'The draft head runs fine on the CPU', body: 'I moved the Turbo 27B\'s MTP draft onto the CPU (--spec-draft-ngl 0) to free VRAM for 128K of context, expecting it to choke. It decoded at 32.85 tok/s, as fast as with the draft on the card. The draft is tiny; the 27B checking it on the GPU is the real bottleneck.' },
  { head: 'Read the template before you wire it up', body: 'The Turbo 27B\'s chat template takes reasoning effort low, medium and xhigh, but rejects high. The DeepSeek harness sends high to every provider by default, so every request would have failed. I map high to xhigh, the model\'s own default.' },
  { head: 'Newer won its place by passing the same test', body: 'Qwen2.5 14B passed tool calling. Qwen3 14B passed it too and took over as a daily driver.' },
];

// the layers a request passes through, top to bottom
export const RIG = [
  { id: 'agents', name: 'Agents', body: 'Harnesses that plan, call tools and edit files, open source and industry grade.', tools: ['Claude Code', 'Codex', 'OpenCode', 'Pi', 'Hermes', 'DeepSeek harness'] },
  { id: 'flows', name: 'Automation', body: 'n8n workflows that run without me watching, like a WordPress pipeline with dozens of nodes.', tools: ['n8n'] },
  { id: 'runtime', name: 'Runtimes', body: 'llama.cpp built from source with HIP and ROCm for the AMD card, run with --jinja chat templates, reasoning-format and MoE offload flags. KoboldCpp served the n8n pipeline.', tools: ['llama.cpp', 'LM Studio', 'KoboldCpp'] },
  { id: 'weights', name: 'Weights', body: 'Open models as GGUF files, picked by size and quant. Three daily drivers, plus the Turbo 27B as the heavy tier.', tools: ['GGUF', 'Unsloth Dynamic quants', 'Vision projectors', 'Image models'] },
  { id: 'metal', name: 'My machine', body: 'Runtimes and weights live here, so prompts never leave it.', tools: ['AMD Radeon RX 6800', '16 GB VRAM', '32 GB RAM', 'ROCm'] },
];

// how the runtime is set up, for the /ai/ page
export const RUN_NOTES = [
  { k: 'Build', v: 'llama.cpp from source', body: 'Compiled with HIP and ROCm so it runs on the AMD RX 6800 instead of falling back to the CPU.' },
  { k: 'Flag', v: '--jinja', body: 'Uses the chat template that ships inside the model, which is what makes tool calls come out in the right format.' },
  { k: 'Flag', v: 'reasoning format', body: 'Keeps a thinking model\'s reasoning apart from its final answer, so the answer is clean.' },
  { k: 'Flag', v: '--spec-type draft-mtp', body: 'The heavy tier drafts two tokens ahead with its own built-in MTP head, no second model needed. 97.7% of drafts are accepted, which takes it from about 20 to 26-31 tok/s.' },
];

// the heavy tier, from Farhan's benchmark notes of 2026-12-07. Every row was measured, not estimated: each
// setup ran an exact-copy test (an IP:port, a 32-char hash and a path, verbatim) and most an 8,000-token
// needle-in-a-haystack test, and every one passed both, so the choice came down to speed against VRAM margin
export const HEAVY = {
  name: 'Qwen3.8 27B Turbo',
  facts: [
    ['Size', '11 GB on disk, IQ2_M at 2.7 bits per weight'],
    ['Design', 'Dense and hybrid: 65 layers, only 16 of them full attention'],
    ['Context', '262,144 tokens native; I run 65,536'],
    ['MTP', 'A built-in multi-token-prediction head, so it drafts for itself'],
    ['KV cache', 'q4_0 for keys and values, about half of q8_0 per token'],
    ['Baseline', 'pp512 365 tok/s, tg128 22.6 tok/s without MTP (llama-bench)'],
  ] as [string, string][],
  card: 16384,      // MB on the RX 6800
  weights: 11031,   // MB the weights take whatever the context
  configs: [
    { name: '64K + MTP', ctx: '65,536', draft: 'MTP draft on the GPU', used: [14802, 15386], free: '~980 MB', speed: '26 to 31 tok/s', accept: '97.7%', pick: true },
    { name: '128K + MTP', ctx: '131,072', draft: 'MTP draft on the CPU', used: [16243, 16243], free: '~125 MB', speed: '32.85 tok/s', accept: '97.7%' },
    { name: '96K, no MTP', ctx: '98,304', draft: 'No drafting', used: [14285, 14285], free: '~2,080 MB', speed: '19.5 tok/s', accept: 'n/a' },
  ],
  why: 'Every setup passed the exact-copy and recall tests, so quality never decided it. 128K was only a little faster, with an eighth of the margin, on a card my desktop already takes 1.5 to 1.9 GB of and that I share with gaming and VMs. 96K without MTP left the most room but ran 37 to 40% slower. 64K with MTP is the balance, and the 128K setup stays documented for the day one job needs that much context.',
  verified: [
    'Exact copy of an IP:port, a 32-character hash and a file path',
    'A passphrase recalled from 8,000 tokens of filler',
    'A real tool call, parsed into clean OpenAI-style tool_calls',
    'A threaded port scanner that matched the real open ports exactly',
  ],
};

// harnesses, in Farhan's words with light editing. The open source four sit on a scale from minimal to
// everything built in, in his order. Only claims that set one apart from the others go here: anything they
// all share (active development, rolling releases) would not say anything about any of them.
export type Harness = { name: string; group: 'Open source' | 'Industry grade'; role: string; take: string; use: string; pick?: string };
export const HARNESSES: Harness[] = [
  { name: 'Pi', group: 'Open source', role: 'Baseline',
    take: 'Pi is the Arch of harnesses: a clean baseline, and you build your way up from it. Great when you want to own every piece of the setup.',
    use: 'Short, focused chats: one task, then a fresh chat.' },
  { name: 'OpenCode', group: 'Open source', role: 'Pi, but populated',
    take: 'Much like Pi, with a lot more already in the box, so there is less to wire up yourself before it is useful.',
    use: 'The way you would use ChatGPT or Claude: one task per chat, then a new one. Not for long, sprawling sessions.' },
  { name: 'Hermes', group: 'Open source', role: 'A personal agent',
    take: 'Hermes is built to be an agent that stays with you, closer to a buddy or a personal assistant than a tool you open for one job. A real use case, just not mine.',
    use: 'Long-running, personal-assistant work.' },
  { name: 'DeepSeek harness', group: 'Open source', role: 'Everything built in', pick: 'Favourite of the open source four',
    take: 'UI first, and everything lives inside the app: plugins, skills, even IM bridges that connect to WhatsApp, with no hunting around for any of it. The others can do all of this, just not this smoothly. It comes from the same ecosystem as the Qwen models I run, and it shows. I left Windows for Arch to control everything and I stay away from Apple for the same reason, so I hate admitting it, but I love this one.',
    use: 'Everything in one app, nothing to hunt for.' },
  { name: 'Claude Code', group: 'Industry grade', role: 'Where I live', pick: 'My pick overall',
    take: 'I prefer the app to the CLI, the same way I prefer DeepSeek\'s app. For a long time the app hid things the CLI showed, like context and usage percentages and MCP status. That gap closed, and now it is where most of my work happens.',
    use: 'Most of my work, with the models below.' },
  { name: 'Codex', group: 'Industry grade', role: 'Fine, then I switched',
    take: 'A month or two on Codex with no real problems. Then I moved to Claude Code and the difference was obvious straight away.',
    use: 'Not in rotation any more.' },
];
// the open source four on the scale, in his order from minimal to everything built in
export const HARNESS_SCALE = HARNESSES.filter((h) => h.group === 'Open source');

// the models he reaches for inside Claude Code, and why
export const CLAUDE_MODELS = [
  { name: 'Sonnet 5.5', role: 'First choice', why: 'It answers most of my pentesting questions, so this is where I start.' },
  { name: 'Sonnet 5', role: 'When context matters', why: 'If a legitimate security request gets refused, Sonnet 5 is better at reading that it is legal work and helping with it.' },
  { name: 'Opus 5.5', role: 'No security angle', why: 'The most careful with anything cyber. For work with no security side at all, it is a blessing.' },
];

// how he prompts, with his own example moved from a website to a game so it does not read as this site
export const PROMPTING = {
  head: 'Prompt it once, properly',
  body: 'Tell an AI "make me a game" and it asks who you are, then hands you something generic. You spend the next 60 or 90 rounds pulling it toward what you meant, burning tokens the whole way. Put that understanding into the first prompt and you get round 60 on round one.',
};

// workflows: one in n8n on a local model, one run by agents
export const FLOWS = [
  { name: 'WordPress pipeline', tag: 'n8n', what: 'An n8n workflow with dozens of nodes. It takes a topic, researches it, writes the article paragraph by paragraph on a local model, checks the draft for issues and posts it to WordPress.', steps: ['Topic', 'Research', 'Write', 'Check', 'Post'],
    note: 'The model ran in KoboldCpp: steady long-form text over an OpenAI-compatible API, no tool calls needed. n8n lived in Docker, so I wrote a proxy fix to connect the two.', stack: ['n8n', 'KoboldCpp', 'Docker', 'WordPress'] },
  { name: 'LinkedIn scheduler', tag: 'Agents', what: 'Reads my site, finds the pages I have not shared yet and lines them up in self-hosted Postiz, Tuesday to Thursday, only after I approve each one.', steps: ['Sitemap', 'New pages', 'Schedule', 'Approve', 'Queue'], human: 'Approve', stack: ['Postiz', 'Temporal', 'Docker'] },
];
