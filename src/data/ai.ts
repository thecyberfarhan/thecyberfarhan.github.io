// The AI workbench section. Everything here is either Farhan's own words or read straight off his
// model folder, so nothing is padded. Verdicts come from the tags he puts in each GGUF filename
// ([TESTED-PASS - ...], [REJECTED - ...], [ACTIVE - ...]); a model with no tag, or a tag we can't read
// in full, has verdict null and simply shows none.

export type Mode = 'text' | 'code' | 'vision' | 'image';
export type Verdict = 'pass' | 'rejected' | 'active' | null;
export interface Model {
  family: string;      // maker or base family
  name: string;        // short display name
  file: string;        // the file as it sits on disk (shown small, for the people who care)
  params: number;      // billions; total for mixture-of-experts
  active?: number;     // billions active per token, for MoE
  quant: string;
  modes: Mode[];
  freed?: boolean;     // refusals removed (abliterated / uncensored / heretic)
  verdict: Verdict;
  note?: string;       // what the tag says it passed for
}

// approximate bits per weight for llama.cpp quant types (Q4_K_M ≈ 4.89 and so on), used for the
// meters and the size estimate; Qwen-Image states its own 4.45 bpw in the filename
const BPW: Record<string, number> = {
  Q8_0: 8.5, Q6_K_L: 6.6, Q5_K_M: 5.69, Q4_K_XL: 4.95, Q4_K_L: 4.95, Q4_K_M: 4.89, Q4_K: 4.89, Q4_K_S: 4.58, Q3_K_M: 3.91, IQ3_XXS: 3.06,
};
export const bpw = (m: Model) => (m.family === 'Qwen-Image' ? 4.45 : BPW[m.quant] ?? 4.9);
export const sizeGB = (m: Model) => (m.params * bpw(m)) / 8;

export const MODELS: Model[] = [
  { family: 'Qwen', name: 'Qwen3 14B', file: 'Qwen3-14B-Uncensored.Q4_K_M', params: 14, quant: 'Q4_K_M', modes: ['text'], freed: true, verdict: 'active' },
  { family: 'Ornith', name: 'Ornith 1.5 9B', file: 'Ornith-1.5-9B-Q8_0', params: 9, quant: 'Q8_0', modes: ['text'], verdict: 'pass', note: 'cybersecurity' },
  { family: 'Qwen', name: 'Qwen3.5 9B', file: 'Qwen3.5-9B-UD-Q4_K_XL', params: 9, quant: 'Q4_K_XL', modes: ['text', 'vision'], verdict: 'pass', note: 'general purpose' },
  { family: 'Qwen', name: 'Qwen3 Coder 30B-A3B', file: 'Qwen3-Coder-30B-A3B-Instruct-Q3_K_M', params: 30, active: 3, quant: 'Q3_K_M', modes: ['code'], verdict: 'rejected' },
  { family: 'Qwen', name: 'Qwen3 30B-A3B 2507', file: 'Qwen_Qwen3-30B-A3B-Instruct-2507-Q4_K_M', params: 30, active: 3, quant: 'Q4_K_M', modes: ['text'], verdict: null },
  { family: 'Qwen', name: 'Qwen3.8 27B', file: 'Huihui-Qwen3.8-27B-abliterated-UD-IQ3_XXS', params: 27, quant: 'IQ3_XXS', modes: ['text'], freed: true, verdict: null },
  { family: 'Qwen', name: 'Qwen2.5 Coder 14B', file: 'Qwen2.5-Coder-14B-Instruct-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['code'], verdict: null },
  { family: 'Qwen', name: 'Qwen2.5 Coder 14B abliterated', file: 'Qwen2.5-Coder-14B-Instruct-abliterated-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['code'], freed: true, verdict: null },
  { family: 'Qwen', name: 'Qwen2.5 Coder 7B', file: 'qwen2.5-coder-7b-instruct-q5_k_m', params: 7, quant: 'Q5_K_M', modes: ['code'], verdict: null },
  { family: 'Qwen', name: 'Qwen2.5 14B', file: 'qwen2.5-14b-instruct-q4_k_m', params: 14, quant: 'Q4_K_M', modes: ['text'], verdict: null },
  { family: 'Qwen', name: 'Qwen2.5 VL 7B', file: 'Qwen_Qwen2.5-VL-7B-Instruct-Q4_K_L', params: 7, quant: 'Q4_K_L', modes: ['text', 'vision'], verdict: null },
  { family: 'Qwen', name: 'Qwen3 4B 2507', file: 'Qwen_Qwen3-4B-Instruct-2507-Q8_0', params: 4, quant: 'Q8_0', modes: ['text'], verdict: null },
  { family: 'Qwen', name: 'Qwen3 1.7B', file: 'Qwen_Qwen3-1.7B-Q8_0', params: 1.7, quant: 'Q8_0', modes: ['text'], verdict: null },
  { family: 'Google', name: 'Gemma 4 12B', file: 'Gemma4-12B-Uncensored.Q4_K_M', params: 12, quant: 'Q4_K_M', modes: ['text', 'vision'], freed: true, verdict: null },
  { family: 'Mistral', name: 'Ministral 3 14B', file: 'Ministral-3-14B-Instruct-2512-Q5_K_M', params: 14, quant: 'Q5_K_M', modes: ['text', 'vision'], verdict: null },
  { family: 'NVIDIA', name: 'Nemotron Nano 9B v2', file: 'nvidia_NVIDIA-Nemotron-Nano-9B-v2-Q6_K_L', params: 9, quant: 'Q6_K_L', modes: ['text'], verdict: null },
  { family: 'Xiaomi', name: 'MiMo v2.6 distill 9B', file: 'mimo-v2.6-distill-qwen-9b-q4_k_m', params: 9, quant: 'Q4_K_M', modes: ['text'], verdict: null },
  { family: 'Ornith', name: 'Ornith 1.5 9B', file: 'Ornith-1.5-9B-Q4_K_M', params: 9, quant: 'Q4_K_M', modes: ['text'], verdict: null },
  { family: 'Ornith', name: 'Ornith 1.0 9B heretic', file: 'Ornith-1.0-9B-heretic-MTP-Q4_K_M', params: 9, quant: 'Q4_K_M', modes: ['text'], freed: true, verdict: null },
  { family: 'Qwythos', name: 'Qwythos 9B', file: 'Huihui-Qwythos-9B-Claude-Mythos-5-1M-abliterated-Q4_K', params: 9, quant: 'Q4_K', modes: ['text'], freed: true, verdict: null },
  { family: 'Inkling', name: 'Inkling 2 Mini', file: 'Inkling-2-Mini-UD-IQ3_XXS', params: 0, quant: 'IQ3_XXS', modes: ['text'], verdict: null },
  { family: 'Black Forest Labs', name: 'FLUX.1 schnell', file: 'flux1-schnell-Q4_K_S', params: 12, quant: 'Q4_K_S', modes: ['image'], verdict: null },
  { family: 'Qwen-Image', name: 'Qwen-Image 2512', file: 'Qwen-Image-2512-Q4_K_M-4.45bpw', params: 20, quant: 'Q4_K_M', modes: ['image'], verdict: null },
];

// the layers a request passes through, top to bottom
export const RIG = [
  { id: 'agents', name: 'Agents', sub: 'Harnesses that plan, call tools and edit files', tools: ['Claude Code', 'Codex', 'OpenCode', 'Pi', 'Hermes', 'DeepSeek app'] },
  { id: 'flows', name: 'Automation', sub: 'Workflows that run without me watching', tools: ['n8n'] },
  { id: 'runtime', name: 'Runtimes', sub: 'What actually loads the weights and serves them', tools: ['llama.cpp', 'LM Studio', 'KoboldCpp'] },
  { id: 'weights', name: 'Weights', sub: 'Open models as GGUF files, picked by size and quant', tools: ['GGUF', 'Unsloth Dynamic quants', 'Vision projectors', 'Image models'] },
  { id: 'metal', name: 'My machine', sub: 'Runtimes and weights live here, so prompts never leave it', tools: [] as string[] },
];

// harnesses, placed only where Farhan has said where they sit
export const HARNESS_ENDS = [
  { name: 'Pi', at: 'minimal', quote: 'Very simple and minimal. You put things on top of Pi and then get it working.' },
  { name: 'DeepSeek app', at: 'complete', quote: 'Completely built, especially the GUI app. Heavier, but I honestly love it.' },
];
export const HARNESS_ALSO = ['Claude Code', 'Codex', 'OpenCode', 'Hermes'];

// workflows built and run with agents
export const FLOWS = [
  { name: 'LinkedIn scheduler', what: 'Reads my site, drafts a post in my voice, checks it against my style rules and queues it in self-hosted Postiz only after I approve it.', steps: ['Sitemap', 'Draft', 'Style check', 'My approval', 'Postiz queue'] },
  { name: 'chat2project', what: 'Turns a long AI chat where I built something into a clean, modular repo with a setup flow and a README.', steps: ['Chat history', 'Brief', 'Modular repo', 'README', 'Published'], link: 'https://github.com/thecyberfarhan/mlbb-linux' },
];
