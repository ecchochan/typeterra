import { App } from '../src/core/app';
import { getCurrentStack } from '../src/core/context';
import { aws } from '../src/providers/aws';

describe('TypeTerra Core', () => {
  describe('App and Stack', () => {
    test('should create an app with a stack', () => {
      const app = new App();
      const stack = app.stack('test-stack', () => {
        // Empty stack
      });

      expect(stack.name).toBe('test-stack');
      expect(app.getStacks()).toHaveLength(1);
    });

    test('should prevent duplicate stack names', () => {
      const app = new App();
      app.stack('duplicate', () => {});

      expect(() => {
        app.stack('duplicate', () => {});
      }).toThrow('Stack "duplicate" already exists');
    });
  });

  describe('AsyncLocalStorage Context', () => {
    test('should auto-register resources to the current stack', () => {
      const app = new App();

      app.stack('auto-register', () => {
        new aws.s3.Bucket('test-bucket', {
          bucket: 'test'
        });
      });

      const stack = app.getStacks()[0];
      expect(stack.getResources()).toHaveLength(1);
    });

    test('should throw error when creating resources outside a stack', () => {
      expect(() => {
        new aws.s3.Bucket('orphan-bucket', {
          bucket: 'orphan'
        });
      }).toThrow('Resources must be defined within an app.stack() block');
    });

    test('should provide current stack via getCurrentStack', () => {
      const app = new App();

      app.stack('current-stack-test', () => {
        const stack = getCurrentStack();
        expect(stack.name).toBe('current-stack-test');
      });
    });
  });

  describe('Proxy-based References', () => {
    test('should create Terraform references via Proxy', () => {
      const app = new App();

      app.stack('proxy-test', () => {
        const bucket = new aws.s3.Bucket('my-bucket', {
          bucket: 'test-bucket'
        });

        // Accessing a property via Proxy should return a TerraformReference
        expect(bucket.arn.toString()).toBe('${aws_s3_bucket.my-bucket.arn}');
        expect(bucket.id.toString()).toBe('${aws_s3_bucket.my-bucket.id}');
        expect(bucket.bucket_domain_name.toString()).toBe(
          '${aws_s3_bucket.my-bucket.bucket_domain_name}'
        );
      });
    });

    test('should allow using references in other resource configs', () => {
      const app = new App();

      app.stack('reference-test', () => {
        const vpc = new aws.ec2.Vpc('my-vpc', {
          cidr_block: '10.0.0.0/16'
        });

        const subnet = new aws.ec2.Subnet('my-subnet', {
          vpc_id: vpc.id,
          cidr_block: '10.0.1.0/24'
        });

        // The config should contain the reference string
        expect(subnet.config.vpc_id).toBe('${aws_vpc.my-vpc.id}');
      });
    });
  });

  describe('Terraform Synthesis', () => {
    test('should synthesize stack to valid Terraform JSON structure', () => {
      const app = new App();

      app.stack('synth-test', () => {
        new aws.s3.Bucket('test-bucket', {
          bucket: 'my-test-bucket',
          tags: { Environment: 'test' }
        });

        new aws.ec2.Vpc('test-vpc', {
          cidr_block: '10.0.0.0/16'
        });
      });

      const stack = app.getStacks()[0];
      const terraform = stack.toTerraform();

      expect(terraform).toHaveProperty('resource');
      expect(terraform.resource).toHaveProperty('aws_s3_bucket');
      expect(terraform.resource).toHaveProperty('aws_vpc');
      expect(terraform.resource.aws_s3_bucket).toHaveProperty('test-bucket');
      expect(terraform.resource.aws_vpc).toHaveProperty('test-vpc');
    });

    test('should handle nested references in Terraform output', () => {
      const app = new App();

      app.stack('nested-refs', () => {
        const bucket = new aws.s3.Bucket('bucket', {
          bucket: 'test'
        });

        new aws.s3.BucketVersioning('versioning', {
          bucket: bucket.id,
          versioning_configuration: {
            status: 'Enabled'
          }
        });
      });

      const stack = app.getStacks()[0];
      const terraform = stack.toTerraform();

      expect(terraform.resource.aws_s3_bucket_versioning.versioning.bucket).toBe(
        '${aws_s3_bucket.bucket.id}'
      );
    });
  });

  describe('Resource Composition', () => {
    test('should support composable resource functions', () => {
      const app = new App();

      // Composable function
      const createBucketWithVersioning = (name: string) => {
        const bucket = new aws.s3.Bucket(name, {
          bucket: `${name}-bucket`
        });

        new aws.s3.BucketVersioning(`${name}-versioning`, {
          bucket: bucket.id,
          versioning_configuration: { status: 'Enabled' }
        });

        return bucket;
      };

      app.stack('composition-test', () => {
        createBucketWithVersioning('app-data');
        createBucketWithVersioning('app-logs');
      });

      const stack = app.getStacks()[0];
      expect(stack.getResources()).toHaveLength(4); // 2 buckets + 2 versioning configs
    });
  });
});
