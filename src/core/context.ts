import { AsyncLocalStorage } from 'node:async_hooks';
import { Stack } from './stack';

/**
 * Global storage for the "current" stack being defined.
 * This allows resources to auto-register without explicit scope passing.
 */
export const scopeContext = new AsyncLocalStorage<Stack>();

/**
 * Get the currently active stack from the async context.
 * Throws if no stack is currently active.
 */
export function getCurrentStack(): Stack {
  const stack = scopeContext.getStore();
  if (!stack) {
    throw new Error(
      'Resources must be defined within an app.stack() block. ' +
        'No active stack found in the current context.'
    );
  }
  return stack;
}

/**
 * Run a function within a stack context.
 * All resources created during this function will be registered to the stack.
 */
export function withStack<T>(stack: Stack, fn: () => T): T {
  return scopeContext.run(stack, fn);
}
