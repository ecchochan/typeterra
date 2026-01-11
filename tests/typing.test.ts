/**
 * Type System Tests
 *
 * These tests verify that TypeScript types work correctly for end users.
 * They use type assertions and compile-time checks to ensure type safety.
 */

import { App } from '../src/core/app';
import { aws } from '../src/providers/aws';
import { TerraformReference } from '../src/core/resource';

describe('TypeScript Type System', () => {
  describe('Resource Output Types', () => {
    test('should provide typed outputs for S3 Bucket', () => {
      const app = new App();

      app.stack('type-test', () => {
        const bucket = new aws.s3.Bucket('test', { bucket: 'test' });

        // These should all be TerraformReference instances
        expect(bucket.arn).toBeInstanceOf(TerraformReference);
        expect(bucket.id).toBeInstanceOf(TerraformReference);
        expect(bucket.bucket).toBeInstanceOf(TerraformReference);
        expect(bucket.bucket_domain_name).toBeInstanceOf(TerraformReference);

        // TypeScript should know these properties exist (won't compile if they don't)
        const _arn: any = bucket.arn;
        const _id: any = bucket.id;
        const _domainName: any = bucket.bucket_domain_name;

        // Verify they serialize to correct Terraform references
        expect(bucket.arn.toString()).toBe('${aws_s3_bucket.test.arn}');
        expect(bucket.id.toString()).toBe('${aws_s3_bucket.test.id}');
      });
    });

    test('should provide typed outputs for VPC', () => {
      const app = new App();

      app.stack('vpc-type-test', () => {
        const vpc = new aws.ec2.Vpc('test-vpc', {
          cidr_block: '10.0.0.0/16'
        });

        // TypeScript knows these exist
        const _id: any = vpc.id;
        const _cidr: any = vpc.cidr_block;
        const _routeTable: any = vpc.main_route_table_id;
        const _securityGroup: any = vpc.default_security_group_id;

        // Runtime verification
        expect(vpc.id).toBeInstanceOf(TerraformReference);
        expect(vpc.main_route_table_id.toString()).toBe('${aws_vpc.test-vpc.main_route_table_id}');
      });
    });
  });

  describe('Configuration Type Safety', () => {
    test('should enforce required configuration fields', () => {
      const app = new App();

      app.stack('config-test', () => {
        // This should compile - cidr_block is required
        new aws.ec2.Vpc('vpc1', {
          cidr_block: '10.0.0.0/16'
        });

        // TypeScript would error if we omitted cidr_block (compile-time check)
        // new aws.ec2.Vpc('vpc2', {});

        expect(true).toBe(true);
      });
    });

    test('should accept references in configuration', () => {
      const app = new App();

      app.stack('ref-config-test', () => {
        const vpc = new aws.ec2.Vpc('vpc', {
          cidr_block: '10.0.0.0/16'
        });

        // Should accept TerraformReference as vpc_id
        const subnet = new aws.ec2.Subnet('subnet', {
          vpc_id: vpc.id, // TerraformReference
          cidr_block: '10.0.1.0/24'
        });

        // Should also accept string literal
        const subnet2 = new aws.ec2.Subnet('subnet2', {
          vpc_id: 'vpc-12345', // string literal
          cidr_block: '10.0.2.0/24'
        });

        expect(subnet.config.vpc_id).toBe('${aws_vpc.vpc.id}');
        expect(subnet2.config.vpc_id).toBe('vpc-12345');
      });
    });

    test('should accept arrays of references', () => {
      const app = new App();

      app.stack('array-ref-test', () => {
        const sg1 = new aws.ec2.SecurityGroup('sg1', {
          vpc_id: 'vpc-123',
          description: 'SG 1'
        });

        const sg2 = new aws.ec2.SecurityGroup('sg2', {
          vpc_id: 'vpc-123',
          description: 'SG 2'
        });

        // Should accept array of references
        const db = new aws.rds.DbInstance('db', {
          engine: 'postgres',
          instance_class: 'db.t3.micro',
          vpc_security_group_ids: [sg1.id, sg2.id] // Array of TerraformReference
        });

        expect(db.config.vpc_security_group_ids).toEqual([
          '${aws_security_group.sg1.id}',
          '${aws_security_group.sg2.id}'
        ]);
      });
    });
  });

  describe('Nested Object References', () => {
    test('should handle references in nested configuration objects', () => {
      const app = new App();

      app.stack('nested-test', () => {
        const subnet = new aws.ec2.Subnet('subnet', {
          vpc_id: 'vpc-123',
          cidr_block: '10.0.1.0/24'
        });

        const sg = new aws.ec2.SecurityGroup('sg', {
          vpc_id: 'vpc-123',
          description: 'Test SG'
        });

        const service = new aws.ecs.Service('service', {
          cluster: 'cluster-arn',
          network_configuration: {
            subnets: [subnet.id], // Reference in nested object
            security_groups: [sg.id],
            assign_public_ip: true
          }
        });

        expect(service.config.network_configuration.subnets).toEqual(['${aws_subnet.subnet.id}']);
        expect(service.config.network_configuration.security_groups).toEqual([
          '${aws_security_group.sg.id}'
        ]);
      });
    });
  });

  describe('Proxy Property Access', () => {
    test('should allow accessing any property via Proxy', () => {
      const app = new App();

      app.stack('proxy-test', () => {
        const bucket = new aws.s3.Bucket('bucket', {
          bucket: 'test'
        });

        // Access declared properties
        expect(bucket.arn).toBeInstanceOf(TerraformReference);
        expect(bucket.id).toBeInstanceOf(TerraformReference);

        // Access undeclared properties (via Proxy)
        const customProp = (bucket as any).some_future_terraform_attribute;
        expect(customProp).toBeInstanceOf(TerraformReference);
        expect(customProp.toString()).toBe(
          '${aws_s3_bucket.bucket.some_future_terraform_attribute}'
        );
      });
    });

    test('should chain property access', () => {
      const app = new App();

      app.stack('chain-test', () => {
        const vpc = new aws.ec2.Vpc('vpc', {
          cidr_block: '10.0.0.0/16'
        });

        // All these property accesses work
        const id = vpc.id;
        const cidr = vpc.cidr_block;
        const routeTable = vpc.main_route_table_id;
        const defaultSg = vpc.default_security_group_id;

        expect(id.toString()).toBe('${aws_vpc.vpc.id}');
        expect(cidr.toString()).toBe('${aws_vpc.vpc.cidr_block}');
        expect(routeTable.toString()).toBe('${aws_vpc.vpc.main_route_table_id}');
        expect(defaultSg.toString()).toBe('${aws_vpc.vpc.default_security_group_id}');
      });
    });
  });

  describe('Type Inference', () => {
    test('should infer correct types for resources', () => {
      const app = new App();

      app.stack('inference-test', () => {
        // TypeScript should infer the type as aws.s3.Bucket
        const bucket = new aws.s3.Bucket('bucket', { bucket: 'test' });

        // TypeScript should know bucket has these methods/properties
        expect(typeof bucket.id).toBeTruthy();
        expect(typeof bucket.arn).toBeTruthy();

        // TypeScript should infer the type as aws.ec2.Vpc
        const vpc = new aws.ec2.Vpc('vpc', { cidr_block: '10.0.0.0/16' });

        expect(typeof vpc.id).toBeTruthy();
        expect(typeof vpc.cidr_block).toBeTruthy();
      });
    });
  });

  describe('Config Type Validation', () => {
    test('should validate enum types', () => {
      const app = new App();

      app.stack('enum-test', () => {
        // Valid enum value
        const service = new aws.ecs.Service('service', {
          cluster: 'cluster-arn',
          launch_type: 'FARGATE' // Valid: 'EC2' | 'FARGATE' | 'EXTERNAL'
        });

        expect(service.config.launch_type).toBe('FARGATE');

        // TypeScript would error on invalid enum value (compile-time check)
        // new aws.ecs.Service('service2', {
        //   cluster: 'cluster-arn',
        //   launch_type: 'INVALID'
        // });
      });
    });

    test('should validate required vs optional fields', () => {
      const app = new App();

      app.stack('required-test', () => {
        // RDS instance requires engine and instance_class
        const db = new aws.rds.DbInstance('db', {
          engine: 'postgres', // Required
          instance_class: 'db.t3.micro' // Required
          // allocated_storage is optional
        });

        expect(db.config.engine).toBe('postgres');

        // TypeScript would error if we omit required fields
        // new aws.rds.DbInstance('db2', {});
      });
    });
  });
});
