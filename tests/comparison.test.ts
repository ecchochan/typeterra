/**
 * Comparison Tests
 *
 * These tests demonstrate the simplification that TypeTerra provides
 * compared to raw Terraform JSON or traditional CDK patterns.
 */

import { App } from '../src/core/app';
import { aws } from '../src/providers/aws';

describe('TypeTerra Simplification Benefits', () => {
  describe('No Scope Passing Required', () => {
    test('Traditional CDK would require scope in every constructor', () => {
      // Traditional CDK/Pulumi pattern:
      // class MyStack extends Stack {
      //   constructor(scope: Construct, id: string) {
      //     super(scope, id);
      //     new S3Bucket(this, 'bucket1', { ... });  // Must pass 'this'
      //     new S3Bucket(this, 'bucket2', { ... });  // Must pass 'this'
      //   }
      // }

      // TypeTerra pattern:
      const app = new App();
      app.stack('my-stack', () => {
        new aws.s3.Bucket('bucket1', { bucket: 'test1' }); // No scope!
        new aws.s3.Bucket('bucket2', { bucket: 'test2' }); // No scope!
      });

      const stack = app.getStacks()[0];
      expect(stack.getResources()).toHaveLength(2);
    });

    test('Composable functions work without scope passing', () => {
      const app = new App();

      // Helper function - no need to pass scope/stack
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

      app.stack('simple-composition', () => {
        createBucketWithVersioning('app-data');
        createBucketWithVersioning('app-logs');
      });

      const stack = app.getStacks()[0];
      expect(stack.getResources()).toHaveLength(4); // 2 buckets + 2 versioning configs
    });
  });

  describe('Simpler Than Raw Terraform JSON', () => {
    test('generates equivalent but simpler than manual JSON', () => {
      // Raw Terraform JSON would be:
      const manualTerraform = {
        resource: {
          aws_vpc: {
            'main-vpc': {
              cidr_block: '10.0.0.0/16',
              enable_dns_hostnames: true
            }
          },
          aws_subnet: {
            subnet: {
              vpc_id: '${aws_vpc.main-vpc.id}',
              cidr_block: '10.0.1.0/24'
            }
          }
        }
      };

      // TypeTerra generates the same thing but with type safety and composability
      const app = new App();
      app.stack('manual-comparison', () => {
        const vpc = new aws.ec2.Vpc('main-vpc', {
          cidr_block: '10.0.0.0/16',
          enable_dns_hostnames: true
        });

        new aws.ec2.Subnet('subnet', {
          vpc_id: vpc.id, // Type-safe reference!
          cidr_block: '10.0.1.0/24'
        });
      });

      const stack = app.getStacks()[0];
      const generated = stack.toTerraform();

      expect(generated).toEqual(manualTerraform);
    });
  });

  describe('Complex Infrastructure Comparison', () => {
    test('demonstrates reduction in boilerplate for complex setup', () => {
      const app = new App();

      // This would be 100+ lines of Terraform JSON manually
      // And would require scope passing in traditional CDK
      app.stack('complex', () => {
        // Network layer
        const vpc = new aws.ec2.Vpc('vpc', {
          cidr_block: '10.0.0.0/16',
          enable_dns_hostnames: true
        });

        const subnet1 = new aws.ec2.Subnet('subnet-1', {
          vpc_id: vpc.id,
          cidr_block: '10.0.1.0/24'
        });

        const subnet2 = new aws.ec2.Subnet('subnet-2', {
          vpc_id: vpc.id,
          cidr_block: '10.0.2.0/24'
        });

        // Security
        const dbSg = new aws.ec2.SecurityGroup('db-sg', {
          vpc_id: vpc.id,
          description: 'Database security group',
          ingress: [
            {
              protocol: 'tcp',
              from_port: 5432,
              to_port: 5432,
              cidr_blocks: ['10.0.0.0/16']
            }
          ]
        });

        // Database
        const dbSubnetGroup = new aws.rds.DbSubnetGroup('db-subnets', {
          subnet_ids: [subnet1.id, subnet2.id]
        });

        const db = new aws.rds.DbInstance('db', {
          engine: 'postgres',
          instance_class: 'db.t3.micro',
          db_subnet_group_name: dbSubnetGroup.name,
          vpc_security_group_ids: [dbSg.id]
        });

        // Verify all resources created and references work
        expect(db.config.vpc_security_group_ids).toEqual(['${aws_security_group.db-sg.id}']);
        expect(dbSubnetGroup.config.subnet_ids).toEqual([
          '${aws_subnet.subnet-1.id}',
          '${aws_subnet.subnet-2.id}'
        ]);
      });

      const stack = app.getStacks()[0];
      expect(stack.getResources().length).toBeGreaterThan(5);

      // The generated Terraform is clean and correct
      const terraform = stack.toTerraform();
      expect(terraform.resource).toHaveProperty('aws_vpc');
      expect(terraform.resource).toHaveProperty('aws_subnet');
      expect(terraform.resource).toHaveProperty('aws_security_group');
      expect(terraform.resource).toHaveProperty('aws_db_instance');
    });
  });

  describe('Code Reusability', () => {
    test('shows how components can be reused without classes', () => {
      const app = new App();

      // Reusable component as a plain function
      const createSecureDatabase = (name: string, vpcId: any, subnetIds: any[]) => {
        const sg = new aws.ec2.SecurityGroup(`${name}-sg`, {
          vpc_id: vpcId,
          description: `Security group for ${name}`,
          ingress: [
            {
              protocol: 'tcp',
              from_port: 5432,
              to_port: 5432,
              cidr_blocks: ['10.0.0.0/16']
            }
          ]
        });

        const subnetGroup = new aws.rds.DbSubnetGroup(`${name}-subnets`, {
          subnet_ids: subnetIds
        });

        return new aws.rds.DbInstance(name, {
          engine: 'postgres',
          instance_class: 'db.t3.micro',
          db_subnet_group_name: subnetGroup.name,
          vpc_security_group_ids: [sg.id],
          skip_final_snapshot: true
        });
      };

      app.stack('reusable', () => {
        const vpc = new aws.ec2.Vpc('vpc', {
          cidr_block: '10.0.0.0/16'
        });

        const subnet = new aws.ec2.Subnet('subnet', {
          vpc_id: vpc.id,
          cidr_block: '10.0.1.0/24'
        });

        // Create two databases using the same component
        createSecureDatabase('app-db', vpc.id, [subnet.id]);
        createSecureDatabase('analytics-db', vpc.id, [subnet.id]);
      });

      const stack = app.getStacks()[0];
      // Each database creates: 1 DB + 1 SG + 1 SubnetGroup = 3 resources
      // 2 databases = 6 resources + 1 VPC + 1 Subnet = 8 total
      expect(stack.getResources()).toHaveLength(8);
    });
  });

  describe('Lines of Code Comparison', () => {
    test('counts LOC savings compared to alternatives', () => {
      // Traditional CDK approach would require:
      // - Class definition with constructor (5 lines)
      // - Scope parameter passing (every resource +1 param)
      // - Import statements for each resource type
      //
      // Estimated: ~50 lines for this example

      // TypeTerra approach:
      // Only ~8 lines of actual code!

      const app = new App();
      app.stack('example', () => {
        const vpc = new aws.ec2.Vpc('vpc', { cidr_block: '10.0.0.0/16' });
        new aws.ec2.Subnet('subnet', { vpc_id: vpc.id, cidr_block: '10.0.1.0/24' });
        new aws.s3.Bucket('bucket', { bucket: 'my-bucket' });
      });

      const stack = app.getStacks()[0];
      expect(stack.getResources()).toHaveLength(3);

      // Verify it generates valid Terraform
      const terraform = stack.toTerraform();
      expect(terraform.resource.aws_vpc).toBeDefined();
      expect(terraform.resource.aws_subnet).toBeDefined();
      expect(terraform.resource.aws_s3_bucket).toBeDefined();
    });
  });

  describe('Type Safety Comparison', () => {
    test('provides same type safety as CDK but with less code', () => {
      const app = new App();

      app.stack('type-safety', () => {
        const vpc = new aws.ec2.Vpc('vpc', {
          cidr_block: '10.0.0.0/16'
        });

        // TypeScript enforces types
        const subnet = new aws.ec2.Subnet('subnet', {
          vpc_id: vpc.id, // Typed reference
          cidr_block: '10.0.1.0/24' // Typed string
        });

        // This would fail TypeScript compilation:
        // new aws.ec2.Subnet('bad', {
        //   vpc_id: 123,  // Type error: number not assignable to string | any
        //   cidr_block: '10.0.1.0/24'
        // });

        expect(subnet.config.vpc_id).toBe('${aws_vpc.vpc.id}');
      });
    });
  });

  describe('Terraform Output Quality', () => {
    test('generates clean, standard Terraform JSON', () => {
      const app = new App();

      app.stack('clean-output', () => {
        const bucket = new aws.s3.Bucket('data', {
          bucket: 'my-data-bucket',
          tags: { Environment: 'Production' }
        });

        new aws.s3.BucketVersioning('data-versioning', {
          bucket: bucket.id,
          versioning_configuration: { status: 'Enabled' }
        });
      });

      const stack = app.getStacks()[0];
      const terraform = stack.toTerraform();

      // Verify it's clean Terraform JSON structure
      expect(terraform).toHaveProperty('resource');
      expect(terraform.resource).toHaveProperty('aws_s3_bucket');
      expect(terraform.resource).toHaveProperty('aws_s3_bucket_versioning');

      // Verify references are correct Terraform format
      expect(terraform.resource.aws_s3_bucket_versioning['data-versioning'].bucket).toBe(
        '${aws_s3_bucket.data.id}'
      );

      // This can be directly used with Terraform CLI
      const jsonOutput = JSON.stringify(terraform, null, 2);
      expect(jsonOutput).toContain('"resource"');
      expect(jsonOutput).toContain('"aws_s3_bucket"');
    });
  });
});
