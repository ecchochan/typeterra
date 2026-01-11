import { Resource } from '../../core/resource';

/**
 * Configuration for aws_s3_bucket
 */
export interface BucketConfig {
  bucket?: string;
  bucket_prefix?: string;
  force_destroy?: boolean;
  object_lock_enabled?: boolean;
  tags?: Record<string, string>;
  [key: string]: any; // Allow additional properties
}

/**
 * AWS S3 Bucket Resource
 *
 * At runtime, this is just a generic Resource.
 * But TypeScript sees it as having specific typed outputs.
 */
export class Bucket extends Resource {
  // TypeScript-only declarations for output attributes
  // These don't exist at runtime - the Proxy handles them
  // Note: 'id' is inherited from Resource base class
  declare readonly arn: string;
  declare readonly bucket: string;
  declare readonly bucket_domain_name: string;
  declare readonly bucket_regional_domain_name: string;
  declare readonly hosted_zone_id: string;
  declare readonly region: string;

  constructor(id: string, config: BucketConfig = {}) {
    super('aws_s3_bucket', id, config);
  }
}

/**
 * Configuration for aws_s3_bucket_versioning
 */
export interface BucketVersioningConfig {
  bucket: string | any; // Can be a reference
  versioning_configuration: {
    status: 'Enabled' | 'Suspended';
    mfa_delete?: 'Enabled' | 'Disabled';
  };
  [key: string]: any;
}

/**
 * AWS S3 Bucket Versioning
 */
export class BucketVersioning extends Resource {
  // Note: 'id' is inherited from Resource base class

  constructor(id: string, config: BucketVersioningConfig) {
    super('aws_s3_bucket_versioning', id, config);
  }
}
