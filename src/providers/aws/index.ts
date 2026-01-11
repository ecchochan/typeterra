/**
 * AWS Provider for TypeTerra
 *
 * This file demonstrates the pattern for creating typed resource classes.
 * In production, this would be auto-generated from Terraform schemas.
 */

export * from './s3';
export * from './ec2';
export * from './rds';
export * from './ecs';

// Namespace export for clean imports: aws.s3.Bucket, aws.ec2.Vpc, etc.
import * as s3 from './s3';
import * as ec2 from './ec2';
import * as rds from './rds';
import * as ecs from './ecs';

export const aws = {
  s3,
  ec2,
  rds,
  ecs
};
