import { getCurrentStack } from './context';

/**
 * Represents a Terraform interpolation reference.
 * Used internally to generate ${resource.attribute} strings.
 */
export class TerraformReference {
  constructor(
    public readonly resourceType: string,
    public readonly resourceId: string,
    public readonly attribute: string
  ) {}

  toString(): string {
    return `\${${this.resourceType}.${this.resourceId}.${this.attribute}}`;
  }

  toJSON(): string {
    return this.toString();
  }
}

/**
 * Base class for all infrastructure resources.
 * Uses Proxy to enable infinite property chaining without runtime overhead.
 */
export class Resource {
  // Internal properties with _ prefix to avoid Proxy conflicts
  public readonly _id: string;
  public readonly _type: string;
  public readonly _config: any;

  constructor(type: string, id: string, config: any) {
    this._type = type;
    this._id = id;
    this._config = this.processConfig(config);

    // Auto-register to the currently active stack
    const stack = getCurrentStack();
    stack.add(this);

    // Return a Proxy that intercepts property access
    // This enables `vpc.main_route_table_id` to work without defining every property
    return new Proxy(this, createReferenceHandler());
  }

  // Getters for backward compatibility
  get id(): string {
    return this._id;
  }

  get type(): string {
    return this._type;
  }

  get config(): any {
    return this._config;
  }

  /**
   * Process the configuration object to handle nested resources and references.
   */
  private processConfig(config: any): any {
    if (config === null || config === undefined) {
      return config;
    }

    if (config instanceof TerraformReference) {
      return config.toString();
    }

    if (Array.isArray(config)) {
      return config.map(item => this.processConfig(item));
    }

    if (typeof config === 'object' && config.constructor === Object) {
      const processed: any = {};
      for (const [key, value] of Object.entries(config)) {
        processed[key] = this.processConfig(value);
      }
      return processed;
    }

    return config;
  }

  /**
   * Get a reference to an attribute of this resource.
   */
  ref(attribute: string): TerraformReference {
    return new TerraformReference(this._type, this._id, attribute);
  }
}

/**
 * Creates a Proxy handler for infinite property chaining.
 * When you access `resource.someProperty`, it returns a TerraformReference.
 */
function createReferenceHandler(): ProxyHandler<Resource> {
  // Properties that should return actual values instead of TerraformReferences
  const internalProps = new Set([
    '_id',
    '_type',
    '_config',
    'processConfig',
    'ref',
    'constructor',
    'config',
    'type' // Getters that should return actual values
  ]);

  return {
    get(target: Resource, prop: string | symbol): any {
      // Handle special symbols
      if (typeof prop === 'symbol') {
        return (target as any)[prop];
      }

      // Return internal properties and methods, and specific getters
      if (internalProps.has(prop) || prop.startsWith('_')) {
        return (target as any)[prop];
      }

      // For all other properties (including 'id' and output attributes), return TerraformReference
      // This enables: vpc.id, vpc.main_route_table_id, bucket.arn, etc.
      return new TerraformReference(target._type, target._id, prop);
    },

    // Prevent setting properties on the proxy
    set(target: Resource, prop: string | symbol, _value: any): boolean {
      throw new Error(
        `Cannot set property "${String(prop)}" on resource "${target._id}". ` +
          `Resources are immutable after creation.`
      );
    }
  };
}
