/**
 * Simple Example: S3 Bucket with Versioning
 *
 * Demonstrates the basic usage pattern.
 */

import { App } from '../src/core/app';
import { aws } from '../src/providers/aws';

const app = new App();

app.stack('my-first-stack', () => {
  // Create an S3 bucket
  const bucket = new aws.s3.Bucket('my-bucket', {
    bucket: 'my-unique-bucket-name-12345',
    tags: {
      Environment: 'Development',
      ManagedBy: 'TypeTerra'
    }
  });

  // Enable versioning
  new aws.s3.BucketVersioning('my-bucket-versioning', {
    bucket: bucket.id, // Reference using Proxy!
    versioning_configuration: {
      status: 'Enabled'
    }
  });

  // The bucket.id is automatically converted to ${aws_s3_bucket.my-bucket.id}
  console.log('Bucket ARN reference:', bucket.arn.toString());
});

app.synth();
