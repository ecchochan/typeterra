import { Stack } from './stack';
import { withStack } from './context';
import { synthesize } from '../synth/synthesizer';

/**
 * The root application container.
 * Manages multiple stacks and orchestrates synthesis.
 */
export class App {
  private stacks: Map<string, Stack> = new Map();

  /**
   * Define a new stack with the given name.
   * The function will execute within the stack's context.
   */
  stack(name: string, fn: () => void): Stack {
    if (this.stacks.has(name)) {
      throw new Error(`Stack "${name}" already exists in this app.`);
    }

    const stack = new Stack(name);
    this.stacks.set(name, stack);

    // Execute the stack definition within the async context
    withStack(stack, fn);

    return stack;
  }

  /**
   * Get all stacks in this application.
   */
  getStacks(): Stack[] {
    return Array.from(this.stacks.values());
  }

  /**
   * Synthesize all stacks to Terraform JSON.
   * Writes output files to the specified directory.
   */
  synth(outdir: string = './output'): void {
    synthesize(this, outdir);
  }
}
