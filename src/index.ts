/**
 * TypeTerra - Type-safe Infrastructure as Code
 *
 * Combines Proxy-based infinite chaining with AsyncLocalStorage
 * for an intuitive, composable IaC experience.
 */

// Core exports
export { App } from './core/app';
export { Stack } from './core/stack';
export { Resource, TerraformReference } from './core/resource';
export { getCurrentStack, withStack } from './core/context';

// Provider exports
export { aws } from './providers/aws';
export * from './providers/aws';

// Synthesis
export { synthesize } from './synth/synthesizer';
