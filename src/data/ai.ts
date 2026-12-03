// The AI workbench section. Everything here is either Farhan's own words or read straight off his
// model folder (~/Drives/HDD-320GB-ext4/AI). The test results come from the tags he writes into each
// GGUF filename, e.g. "[TESTED-FAIL - wrong <tools> tag, tool-calling broken, whole Coder family
// affected]", so nothing is padded. A model with no tag has verdict null and shows none.

export type Mode = 'text' | 'code' | 'vision' | 'image';
export type Verdict = 'active' | 'pass' | 'fail' | 'rejected' | 'bench' | null;
export type Check = 'tool' | 'security' | 'scripting' | 'speed';
export type Result = { ok: boolean; detail: string };
export interface Model {
  family: string;      // maker or base family
  name: string;        // short display name
  file: string;        // the file as it sits on disk (shown small, for the people who care)
  params: number;      // billions; total for mixture-of-experts; 0 if unknown
  active?: number;     // billions active per token, for MoE
  quant: string;
  modes: Mode[];
  freed?: boolean;     // refusals removed (abliterated / uncensored / heretic)
  verdict: Verdict;
  note?: string;       // a few words from the tag, shown on the card
  checks?: Partial<Record<Check, Result>>;
  outcome?: string;    // the end of the line in the test log
}

// approximate bits per weight for llama.cpp quant types, used for the meters and size estimates;
// Qwen-Image states its own 4.45 bpw in the filename
const BPW: Record<string, number> = {
  Q8_0: 8.5, Q6_K_L: 6.6, Q5_K_M: 5.69, Q4_K_XL: 4.95, Q4_K_L: 4.95, Q4_K_M: 4.89, Q4_K: 4.89, Q4_K_S: 4.58,
  Q3_K_M: 3.91, IQ3_M: 3.66, IQ3_XXS: 3.06, IQ2_M: 2.7,
};
export const bpw = (m: Model) => (m.family === 'Qwen-Image' ? 4.45 : BPW[m.quant] ?? 4.9);
export const sizeGB = (m: Model) => (m.params * bpw(m)) / 8;

export const MODELS: Model[] = [
  // tested, in the order they sit in the test log
  { family: 'Qwen', name: 'Qwen3 14B', file: 'Qwen3-14B-Uncensored.Q4_K_M', params: 14, quant: 'Q4_K_M', modes: ['text'], freed: true, verdict: 'active', note: 'tool calling',
    checks: { tool: { ok: true, detail: 'Tool calling confirmed' } }, outcome: 'Daily driver' },
  { family: 'Qwen', name: 'Qwen3 30B-A3B 2507', file: 'Qwen_Qwen3-30B-A3B-Instruct-2507-Q4_K_M', params: 30, active: 3, quant: 'Q4_K_M', modes: ['text'], verdict: 'pass', note: 'escalation tier',
    checks: { tool: { ok: true, detail: 'Tool calling confirmed' } }, outcome: 'Escalation tier, -ncmoe 18' },
  { family: 'Qwen', name: 'Qwen2.5 14B', file: 'qwen2.5-14b-instruct-q4_k_m', params: 14, quant: 'Q4_K_M', modes: ['text'], verdict: 'pass', note: 'superseded',
    checks: { tool: { ok: true, detail: 'Tool calling confirmed' } }, outcome: 'Superseded by Qwen3 14B' },
  { family: 'Ornith', name: 'Ornith 1.5 9B', file: 'Ornith-1.5-9B-Q8_0', params: 9, quant: 'Q8_0', modes: ['text'], verdict: 'pass', note: 'cybersecurity',
    checks: { security: { ok: true, detail: 'DVWA Low and Medium: CSRF and SQLi confirmed' } }, outcome: 'Passed for security work' },
  { family: 'Qwen', name: 'Qwen3.5 9B', file: 'Qwen3.5-9B-UD-Q4_K_XL', params: 9, quant: 'Q4_K_XL', modes: ['text', 'vision'], verdict: 'pass', note: 'general purpose',
    checks: { scripting: { ok: true, detail: 'Scripting smoke test passed' } }, outcome: 'Passed, general purpose' },
  { family: 'Qwen', name: 'Qwen2.5 Coder 14B abliterated', file: 'Qwen2.5-Coder-14B-Instruct-abliterated-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['code'], freed: true, verdict: 'fail',
    checks: { tool: { ok: false, detail: 'Wrong <tools> tag, so tool calls break. The whole Coder family is affected' } }, outcome: 'Failed' },
  { family: 'Qwen', name: 'Qwen2.5 Coder 14B', file: 'Qwen2.5-Coder-14B-Instruct-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['code'], verdict: 'fail',
    checks: { tool: { ok: false, detail: 'Same wrong <tools> tag, so it is not the abliteration' } }, outcome: 'Failed' },
  { family: 'Qwen', name: 'Qwen2.5 Coder 7B', file: 'qwen2.5-coder-7b-instruct-q5_k_m', params: 7, quant: 'Q5_K_M', modes: ['code'], verdict: 'fail',
    checks: { tool: { ok: false, detail: 'Writes the call out as markdown instead of making it' } }, outcome: 'Failed' },
  { family: 'Qwen', name: 'Qwen3 Coder 30B-A3B', file: 'Qwen3-Coder-30B-A3B-Instruct-Q3_K_M', params: 30, active: 3, quant: 'Q3_K_M', modes: ['code'], verdict: 'rejected',
    checks: { speed: { ok: false, detail: 'MoE offload to the CPU is too slow for a coder' } }, outcome: 'Rejected' },
  { family: 'Xiaomi', name: 'MiMo v2.6 distill 9B', file: 'mimo-v2.6-distill-qwen-9b-q4_k_m', params: 9, quant: 'Q4_K_M', modes: ['text'], verdict: 'bench', note: 'not selected',
    checks: {}, outcome: 'Comparison only, not selected' },
  // on the drive, not tagged yet
  { family: 'Qwen', name: 'Qwen3.8 27B abliterated', file: 'Huihui-Qwen3.8-27B-abliterated-UD-IQ3_XXS', params: 27, quant: 'IQ3_XXS', modes: ['text'], freed: true, verdict: null },
  { family: 'Qwen', name: 'Qwen3.8 27B NEO Coder', file: 'Qwen3.8-27B-TurboFCFusion-735-882-Here-Uncen-NEO-CODER-MAX-IQ3_M', params: 27, quant: 'IQ3_M', modes: ['code'], freed: true, verdict: null },
  { family: 'Qwen', name: 'Qwen3.8 27B NEO Coder MTP', file: 'Qwen3.8-27B-TurboFCFusion-735-882-Here-Uncen-NEO-CODER-MAX-MTP-IQ2_M', params: 27, quant: 'IQ2_M', modes: ['code'], freed: true, verdict: null },
  { family: 'DeepSeek', name: 'DeepSeek R1 Distill Qwen 14B', file: 'uncensoredai_UncensoredLM-DeepSeek-R1-Distill-Qwen-14B-Q4_K_M', params: 14, quant: 'Q4_K_M', modes: ['text'], freed: true, verdict: null },
  { family: 'Google', name: 'Gemma 4 12B', file: 'Gemma4-12B-Uncensored.Q4_K_M', params: 12, quant: 'Q4_K_M', modes: ['text', 'vision'], freed: true, verdict: null },
  { family: 'Mistral', name: 'Ministral 3 14B', file: 'Ministral-3-14B-Instruct-2512-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['text', 'vision'], verdict: null },
  { family: 'NVIDIA', name: 'Nemotron Nano 9B v2', file: 'nvidia_NVIDIA-Nemotron-Nano-9B-v2-Q6_K_L', params: 9, quant: 'Q6_K_L', modes: ['text'], verdict: null },
  { family: 'Ornith', name: 'Ornith 1.5 9B', file: 'Ornith-1.5-9B-Q4_K_M', params: 9, quant: 'Q4_K_M', modes: ['text'], verdict: null },
  { family: 'Ornith', name: 'Ornith 1.0 9B heretic', file: 'Ornith-1.0-9B-heretic-MTP-Q4_K_M', params: 9, quant: 'Q4_K_M', modes: ['text'], freed: true, verdict: null },
  { family: 'Qwythos', name: 'Qwythos 9B', file: 'Huihui-Qwythos-9B-Claude-Mythos-5-1M-abliterated-Q4_K', params: 9, quant: 'Q4_K', modes: ['text'], freed: true, verdict: null },
  { family: 'Inkling', name: 'Inkling 2 Mini', file: 'Inkling-2-Mini-UD-IQ3_XXS', params: 0, quant: 'IQ3_XXS', modes: ['text'], verdict: null },
  { family: 'Qwen', name: 'Qwen2.5 VL 7B', file: 'Qwen_Qwen2.5-VL-7B-Instruct-Q4_K_L', params: 7, quant: 'Q4_K_L', modes: ['text', 'vision'], verdict: null },
  { family: 'Qwen', name: 'Qwen3 4B 2507', file: 'Qwen_Qwen3-4B-Instruct-2507-Q8_0', params: 4, quant: 'Q8_0', modes: ['text'], verdict: null },
  { family: 'Qwen', name: 'Qwen3 1.7B', file: 'Qwen_Qwen3-1.7B-Q8_0', params: 1.7, quant: 'Q8_0', modes: ['text'], verdict: null },
  { family: 'Black Forest Labs', name: 'FLUX.1 schnell', file: 'flux1-schnell-Q4_K_S', params: 12, quant: 'Q4_K_S', modes: ['image'], verdict: null },
  { family: 'Qwen-Image', name: 'Qwen-Image 2512', file: 'Qwen-Image-2512-Q4_K_M-4.45bpw_2', params: 20, quant: 'Q4_K_M', modes: ['image'], verdict: null },
];

export const CHECKS: [Check, string][] = [['tool', 'Tool calling'], ['security', 'Security task'], ['scripting', 'Scripting'], ['speed', 'Speed on my card']];

// what the test log taught, each line backed by the tags above
export const FINDINGS = [
  { head: 'A whole family failed tool calling', body: 'Both Qwen2.5 Coder 14B builds write the wrong <tools> tag, so their tool calls never run, and the 7B writes the call out as markdown. The stock 14B fails exactly like the abliterated one, so removing refusals was not the cause.' },
  { head: 'Same design, different job, different verdict', body: 'Two 30B mixture-of-experts models, both leaning on the CPU for their experts. The instruct one stays as the escalation tier. The coder one was too slow for the coder role and got rejected.' },
  { head: 'Newer won its place by passing the same test', body: 'Qwen2.5 14B passed tool calling. Qwen3 14B passed it too and took over as the daily driver.' },
];

// the layers a request passes through, top to bottom
export const RIG = [
  { id: 'agents', name: 'Agents', body: 'Harnesses that plan, call tools and edit files, open source and industry grade.', tools: ['Claude Code', 'Codex', 'OpenCode', 'Pi', 'Hermes', 'DeepSeek app'] },
  { id: 'flows', name: 'Automation', body: 'n8n workflows that run without me watching, like a WordPress pipeline with dozens of nodes.', tools: ['n8n'] },
  { id: 'runtime', name: 'Runtimes', body: 'llama.cpp built from source with HIP and ROCm for the AMD card, run with --jinja chat templates, reasoning-format and MoE offload flags. KoboldCpp served the n8n pipeline.', tools: ['llama.cpp', 'LM Studio', 'KoboldCpp'] },
  { id: 'weights', name: 'Weights', body: 'Open models as GGUF files, picked by size and quant. Qwen3 14B is the daily driver; Qwen3 30B-A3B is the escalation tier.', tools: ['GGUF', 'Unsloth Dynamic quants', 'Vision projectors', 'Image models'] },
  { id: 'metal', name: 'My machine', body: 'Runtimes and weights live here, so prompts never leave it.', tools: ['AMD Radeon RX 6800', '16 GB VRAM', '32 GB RAM', 'ROCm'] },
];

// harnesses: two placed on the scale in Farhan's words, the rest grouped the way he groups them
export const HARNESS_ENDS = [
  { name: 'Pi', at: 'minimal', quote: 'Very simple and minimal. You put things on top of Pi and then get it working.' },
  { name: 'DeepSeek app', at: 'complete', quote: 'Completely built, especially the GUI app. Heavier, but I honestly love it.' },
];
export const HARNESS_GROUPS = [
  { name: 'Open source', items: ['Pi', 'OpenCode', 'Hermes'] },
  { name: 'Industry grade', items: ['Claude Code', 'Codex'], pick: 'Claude Code', why: 'Between these two, I pick Claude Code.' },
];

// workflows built with n8n and with agents
export const FLOWS = [
  { name: 'WordPress pipeline', tag: 'n8n', what: 'An n8n workflow with dozens of nodes. It takes a topic, researches it, writes the article paragraph by paragraph on a local model, checks the draft for issues and posts it to WordPress.', steps: ['Topic', 'Research', 'Write', 'Check', 'WordPress'],
    note: 'The model ran in KoboldCpp: steady long-form text over an OpenAI-compatible API, no tool calls needed. n8n lived in Docker, so I wrote a proxy fix to connect the two.' },
  { name: 'LinkedIn scheduler', tag: 'Agents', what: 'Reads my site, finds the pages I have not shared yet and lines them up in self-hosted Postiz, Tuesday to Thursday, only after I approve each one.', steps: ['Sitemap', 'New pages', 'Schedule', 'My approval', 'Postiz'] },
  { name: 'chat2project', tag: 'Agents', what: 'Turns a long AI chat where I built something into a clean, modular repo with a setup flow and a README.', steps: ['Chat', 'Brief', 'Repo', 'README', 'Published'], link: 'https://github.com/thecyberfarhan/mlbb-linux' },
];
