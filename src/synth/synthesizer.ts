import * as fs from 'node:fs';
import * as path from 'node:path';
import { App } from '../core/app';

/**
 * Synthesizes all stacks in an App to Terraform JSON files.
 */
export function synthesize(app: App, outdir: string): void {
  // Ensure output directory exists
  if (!fs.existsSync(outdir)) {
    fs.mkdirSync(outdir, { recursive: true });
  }

  const stacks = app.getStacks();

  if (stacks.length === 0) {
    console.warn('No stacks defined in the application.');
    return;
  }

  console.log(`Synthesizing ${stacks.length} stack(s) to ${outdir}...`);

  for (const stack of stacks) {
    const filename = `${stack.name}.tf.json`;
    const filepath = path.join(outdir, filename);

    const terraform = stack.toTerraform();
    const json = JSON.stringify(terraform, null, 2);

    fs.writeFileSync(filepath, json, 'utf-8');
    console.log(`  ✓ ${filename} (${stack.getResources().length} resources)`);
  }

  console.log(
    `\nSynthesis complete! Run 'terraform init && terraform plan' in ${outdir} to preview.`
  );
}
