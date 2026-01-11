/**
 * Example: Component Composition Pattern
 *
 * Shows how to build reusable infrastructure components.
 */

import { App } from '../src/core/app';
import { aws } from '../src/providers/aws';

const app = new App();

/**
 * Reusable VPC Component
 * Creates a VPC with public and private subnets
 */
function createVpcNetwork(name: string, cidrBlock: string) {
  const vpc = new aws.ec2.Vpc(`${name}-vpc`, {
    cidr_block: cidrBlock,
    enable_dns_hostnames: true,
    enable_dns_support: true,
    tags: { Name: name }
  });

  const publicSubnet = new aws.ec2.Subnet(`${name}-public`, {
    vpc_id: vpc.id,
    cidr_block: `${cidrBlock.split('.')[0]}.${cidrBlock.split('.')[1]}.1.0/24`,
    map_public_ip_on_launch: true,
    tags: { Name: `${name}-public` }
  });

  const privateSubnet = new aws.ec2.Subnet(`${name}-private`, {
    vpc_id: vpc.id,
    cidr_block: `${cidrBlock.split('.')[0]}.${cidrBlock.split('.')[1]}.2.0/24`,
    tags: { Name: `${name}-private` }
  });

  return { vpc, publicSubnet, privateSubnet };
}

/**
 * Reusable Database Component
 */
function createDatabase(name: string, vpcId: any, subnetIds: any[]) {
  const dbSubnetGroup = new aws.rds.DbSubnetGroup(`${name}-subnet-group`, {
    name: `${name}-subnet-group`,
    subnet_ids: subnetIds
  });

  const dbSecurityGroup = new aws.ec2.SecurityGroup(`${name}-db-sg`, {
    vpc_id: vpcId,
    description: `Security group for ${name} database`,
    ingress: [
      {
        protocol: 'tcp',
        from_port: 5432,
        to_port: 5432,
        cidr_blocks: ['10.0.0.0/16']
      }
    ]
  });

  return new aws.rds.DbInstance(`${name}-db`, {
    engine: 'postgres',
    instance_class: 'db.t3.micro',
    allocated_storage: 20,
    db_name: name.replace(/-/g, '_'),
    username: 'admin',
    skip_final_snapshot: true,
    db_subnet_group_name: dbSubnetGroup.name,
    vpc_security_group_ids: [dbSecurityGroup.id]
  });
}

// Use the components
app.stack('staging-environment', () => {
  // Create network infrastructure
  const network = createVpcNetwork('staging', '10.1.0.0/16');

  // Create database using the network
  const db = createDatabase('staging-app', network.vpc.id, [
    network.publicSubnet.id,
    network.privateSubnet.id
  ]);

  // Create application bucket
  new aws.s3.Bucket('staging-data', {
    bucket: 'staging-app-data',
    tags: {
      Environment: 'Staging',
      DatabaseEndpoint: db.endpoint.toString()
    }
  });
});

app.synth();
