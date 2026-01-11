import { Resource } from './resource';

/**
 * Represents a logical grouping of infrastructure resources.
 * Maps to a Terraform configuration file.
 */
export class Stack {
  public readonly resources: Map<string, Resource> = new Map();
  private resourceIdCounts: Map<string, number> = new Map();

  constructor(public readonly name: string) {}

  /**
   * Register a resource to this stack.
   * Ensures unique IDs and tracks all resources for synthesis.
   */
  add(resource: Resource): void {
    // Ensure unique IDs within the stack
    const baseId = resource._id;
    const count = this.resourceIdCounts.get(baseId) || 0;

    if (count > 0) {
      throw new Error(
        `Duplicate resource ID "${baseId}" in stack "${this.name}". ` +
          `Each resource must have a unique ID within its stack.`
      );
    }

    this.resourceIdCounts.set(baseId, count + 1);
    this.resources.set(resource._id, resource);
  }

  /**
   * Get all resources in this stack as an array.
   */
  getResources(): Resource[] {
    return Array.from(this.resources.values());
  }

  /**
   * Convert stack to Terraform JSON format.
   */
  toTerraform(): Record<string, any> {
    const terraform: Record<string, any> = {
      resource: {}
    };

    for (const resource of this.resources.values()) {
      const resourceType = resource._type;

      if (!terraform.resource[resourceType]) {
        terraform.resource[resourceType] = {};
      }

      terraform.resource[resourceType][resource._id] = resource._config;
    }

    return terraform;
  }
}
