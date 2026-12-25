// Prints the two sample PDFs from the HTML files next to this script: node scripts/report/build.mjs [folder to write to]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const here = new URL('.', import.meta.url).pathname, out = resolve(process.argv[2] ?? join(here, '../../public/assets')), dir = mkdtempSync(join(tmpdir(), 'report-'));
for (const [src, pdf] of [['report', 'Sample_Pentest_Report'], ['appendix', 'Sample_Technical_Appendix']]) execFileSync(process.env.CHROME ?? 'chromium', ['--headless=new', '--no-sandbox', `--user-data-dir=${dir}`, '--no-pdf-header-footer', `--print-to-pdf=${join(out, pdf + '.pdf')}`, `file://${here}${src}.html`], { stdio: 'ignore' });
rmSync(dir, { recursive: true, force: true }); console.log('written to ' + out);
