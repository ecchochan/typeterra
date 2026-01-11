/**
 * Example: Full-Stack Web Application Infrastructure
 *
 * Demonstrates:
 * - Implicit scope via AsyncLocalStorage
 * - Proxy-based property chaining
 * - Resource composition and reusability
 * - Type-safe references between resources
 */

import { App } from '../src/core/app';
import { aws } from '../src/providers/aws';

const app = new App();

// Reusable component: Database layer
const DatabaseLayer = (vpcId: string) => {
  // Implicitly attaches to the current open stack!
  const dbSecurityGroup = new aws.ec2.SecurityGroup('db-sg', {
    vpc_id: vpcId,
    description: 'Database security group',
    ingress: [
      {
        protocol: 'tcp',
        from_port: 5432,
        to_port: 5432,
        cidr_blocks: ['10.0.0.0/16']
      }
    ],
    egress: [
      {
        protocol: '-1',
        from_port: 0,
        to_port: 0,
        cidr_blocks: ['0.0.0.0/0']
      }
    ]
  });

  return new aws.rds.DbInstance('postgres-main', {
    engine: 'postgres',
    engine_version: '15.3',
    instance_class: 'db.t3.micro',
    allocated_storage: 20,
    db_name: 'appdb',
    username: 'admin',
    skip_final_snapshot: true,
    vpc_security_group_ids: [dbSecurityGroup.id], // Strong typing reference
    tags: { Name: 'Main Database' }
  });
};

// Define the Main Stack
app.stack('production-us-east-1', () => {
  // 1. Networking
  const vpc = new aws.ec2.Vpc('main-vpc', {
    cidr_block: '10.0.0.0/16',
    enable_dns_hostnames: true,
    enable_dns_support: true,
    tags: { Project: 'RichApp', Environment: 'Production' }
  });

  // Create subnets
  const subnet1 = new aws.ec2.Subnet('subnet-1', {
    vpc_id: vpc.id, // Proxy-based reference!
    cidr_block: '10.0.1.0/24',
    availability_zone: 'us-east-1a',
    tags: { Name: 'Public Subnet 1' }
  });

  const subnet2 = new aws.ec2.Subnet('subnet-2', {
    vpc_id: vpc.id,
    cidr_block: '10.0.2.0/24',
    availability_zone: 'us-east-1b',
    tags: { Name: 'Public Subnet 2' }
  });

  // 2. Storage (Using fluent chaining)
  const assets = new aws.s3.Bucket('assets', {
    bucket: 'app-assets-prod-v1',
    tags: { Purpose: 'Static Assets' }
  });

  // Enable versioning on the bucket
  new aws.s3.BucketVersioning('assets-versioning', {
    bucket: assets.id,
    versioning_configuration: {
      status: 'Enabled'
    }
  });

  // 3. Database (Using our component)
  const db = DatabaseLayer(vpc.id);

  // 4. Compute
  const cluster = new aws.ecs.Cluster('app-cluster', {
    name: 'production-cluster',
    tags: { Environment: 'Production' }
  });

  // Security group for ECS tasks
  const ecsSecurityGroup = new aws.ec2.SecurityGroup('ecs-sg', {
    vpc_id: vpc.id,
    description: 'ECS tasks security group',
    ingress: [
      {
        protocol: 'tcp',
        from_port: 80,
        to_port: 80,
        cidr_blocks: ['0.0.0.0/0']
      }
    ],
    egress: [
      {
        protocol: '-1',
        from_port: 0,
        to_port: 0,
        cidr_blocks: ['0.0.0.0/0']
      }
    ]
  });

  // Task definition
  const taskDef = new aws.ecs.TaskDefinition('web-task', {
    family: 'web-app',
    network_mode: 'awsvpc',
    requires_compatibilities: ['FARGATE'],
    cpu: '256',
    memory: '512',
    container_definitions: JSON.stringify([
      {
        name: 'web',
        image: 'nginx:latest',
        portMappings: [{ containerPort: 80, protocol: 'tcp' }],
        environment: [
          { name: 'DB_HOST', value: db.address }, // Deep property access!
          { name: 'ASSETS_BUCKET', value: assets.bucket }
        ]
      }
    ])
  });

  // ECS Service
  new aws.ecs.Service('web-service', {
    name: 'web-service',
    cluster: cluster.id,
    task_definition: taskDef.arn,
    desired_count: 2,
    launch_type: 'FARGATE',
    network_configuration: {
      subnets: [subnet1.id, subnet2.id],
      security_groups: [ecsSecurityGroup.id],
      assign_public_ip: true
    }
  });
});

// Execute synthesis
app.synth();

console.log('\n🎉 Infrastructure code synthesized successfully!');
console.log('Check the ./output directory for Terraform JSON files.');
