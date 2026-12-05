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
}

// approximate bits per weight for llama.cpp quant types, for the size estimates; Qwen-Image states
// its own 4.45 bpw in the filename
const BPW: Record<string, number> = {
  Q8_0: 8.5, Q6_K_L: 6.6, Q5_K_M: 5.69, Q4_K_XL: 4.95, Q4_K_L: 4.95, Q4_K_M: 4.89, Q4_K: 4.89, Q4_K_S: 4.58,
  Q3_K_M: 3.91, IQ3_M: 3.66, IQ3_XXS: 3.06, IQ2_M: 2.7,
};
export const bpw = (m: Model) => (m.family === 'Qwen-Image' ? 4.45 : BPW[m.quant] ?? 4.9);
export const sizeGB = (m: Model) => (m.params * bpw(m)) / 8;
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
  // the rest of the tested ones, in test-log order
  { family: 'Qwen', name: 'Qwen3 30B-A3B', file: 'Qwen_Qwen3-30B-A3B-Instruct-2507-Q4_K_M', params: 30, active: 3, quant: 'Q4_K_M', modes: ['text'], extras: ['2507 release'], verdict: 'escalation', outcome: 'Escalation tier, -ncmoe 18',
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
  { family: 'Qwen', name: 'Qwen3.8 27B NEO Coder MTP', file: 'Qwen3.8-27B-TurboFCFusion-735-882-Here-Uncen-NEO-CODER-MAX-MTP-IQ2_M', params: 27, quant: 'IQ2_M', modes: ['code'], freed: 'Uncensored', extras: ['MTP'], verdict: 'benched', outcome: BENCHED },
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
  driver: 'Daily driver', escalation: 'Escalation tier', pass: 'Passed', fail: 'Failed', rejected: 'Rejected', compare: 'Comparison', benched: 'Benched',
};
export const DRIVERS = MODELS.filter((m) => m.verdict === 'driver');
export const LOGGED = MODELS.filter((m) => m.checks || m.verdict === 'compare');

export const CHECKS: [Check, string][] = [['daily', 'In daily use'], ['tool', 'Tool calling'], ['security', 'Security task'], ['scripting', 'Scripting'], ['speed', 'Speed on my card']];

// what the test log taught, each line backed by the tags above
export const FINDINGS = [
  { head: 'A whole family failed tool calling', body: 'Both Qwen2.5 Coder 14B builds write the wrong <tools> tag, so their tool calls never run, and the 7B writes the call out as markdown. The stock 14B fails exactly like the abliterated one, so removing refusals was not the cause.' },
  { head: 'Same design, different job, different verdict', body: 'Two 30B mixture-of-experts models, both leaning on the CPU for their experts. The instruct one stays as the escalation tier. The coder one was too slow for the coder role and got rejected.' },
  { head: 'Newer won its place by passing the same test', body: 'Qwen2.5 14B passed tool calling. Qwen3 14B passed it too and took over as a daily driver.' },
];

// the layers a request passes through, top to bottom
export const RIG = [
  { id: 'agents', name: 'Agents', body: 'Harnesses that plan, call tools and edit files, open source and industry grade.', tools: ['Claude Code', 'Codex', 'OpenCode', 'Pi', 'Hermes', 'DeepSeek harness'] },
  { id: 'flows', name: 'Automation', body: 'n8n workflows that run without me watching, like a WordPress pipeline with dozens of nodes.', tools: ['n8n'] },
  { id: 'runtime', name: 'Runtimes', body: 'llama.cpp built from source with HIP and ROCm for the AMD card, run with --jinja chat templates, reasoning-format and MoE offload flags. KoboldCpp served the n8n pipeline.', tools: ['llama.cpp', 'LM Studio', 'KoboldCpp'] },
  { id: 'weights', name: 'Weights', body: 'Open models as GGUF files, picked by size and quant. Three daily drivers, plus Qwen3 30B-A3B as the escalation tier.', tools: ['GGUF', 'Unsloth Dynamic quants', 'Vision projectors', 'Image models'] },
  { id: 'metal', name: 'My machine', body: 'Runtimes and weights live here, so prompts never leave it.', tools: ['AMD Radeon RX 6800', '16 GB VRAM', '32 GB RAM', 'ROCm'] },
];

// how the runtime is set up, for the /ai/ page
export const RUN_NOTES = [
  { k: 'Build', v: 'llama.cpp from source', body: 'Compiled with HIP and ROCm so it runs on the AMD RX 6800 instead of falling back to the CPU.' },
  { k: 'Flag', v: '--jinja', body: 'Uses the chat template that ships inside the model, which is what makes tool calls come out in the right format.' },
  { k: 'Flag', v: 'reasoning format', body: 'Keeps a thinking model\'s reasoning apart from its final answer, so the answer is clean.' },
  { k: 'Flag', v: '-ncmoe 18', body: 'Keeps the experts of 18 layers on the CPU, which is how a 30B mixture-of-experts fits beside a 16 GB card as the escalation tier.' },
];

// harnesses: the open source ones on a scale from minimal to everything built in, in Farhan's order;
// quotes are his words
export const HARNESS_SCALE = [
  { name: 'Pi', quote: 'Very simple and minimal. You put things on top of Pi and then get it working.' },
  { name: 'OpenCode' },
  { name: 'Hermes' },
  { name: 'DeepSeek harness', quote: 'Completely built, especially the GUI app. Heavier, but I honestly love it.' },
];
export const HARNESS_GROUPS = [
  { name: 'Open source', items: ['Pi', 'OpenCode', 'Hermes', 'DeepSeek harness'] },
  { name: 'Industry grade', items: ['Claude Code', 'Codex'], pick: 'Claude Code', why: 'Between these two, I pick Claude Code.' },
];

// workflows built with n8n and with agents
export const FLOWS = [
  { name: 'WordPress pipeline', tag: 'n8n', what: 'An n8n workflow with dozens of nodes. It takes a topic, researches it, writes the article paragraph by paragraph on a local model, checks the draft for issues and posts it to WordPress.', steps: ['Topic', 'Research', 'Write', 'Check', 'Post'],
    note: 'The model ran in KoboldCpp: steady long-form text over an OpenAI-compatible API, no tool calls needed. n8n lived in Docker, so I wrote a proxy fix to connect the two.', stack: ['n8n', 'KoboldCpp', 'Docker', 'WordPress'] },
  { name: 'LinkedIn scheduler', tag: 'Agents', what: 'Reads my site, finds the pages I have not shared yet and lines them up in self-hosted Postiz, Tuesday to Thursday, only after I approve each one.', steps: ['Sitemap', 'New pages', 'Schedule', 'Approve', 'Queue'], human: 'Approve', stack: ['Postiz', 'Temporal', 'Docker'] },
  { name: 'chat2project', tag: 'Agents', what: 'Turns a long AI chat where I built something into a clean, modular repo with a setup flow and a README.', steps: ['Chat', 'Brief', 'Repo', 'README', 'Publish'], stack: ['Claude', 'GitHub'], link: 'https://github.com/thecyberfarhan/mlbb-linux' },
];
