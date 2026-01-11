import { Resource } from '../../core/resource';

/**
 * Configuration for aws_vpc
 */
export interface VpcConfig {
  cidr_block: string;
  instance_tenancy?: 'default' | 'dedicated';
  enable_dns_hostnames?: boolean;
  enable_dns_support?: boolean;
  tags?: Record<string, string>;
  [key: string]: any;
}

/**
 * AWS VPC Resource
 */
export class Vpc extends Resource {
  declare readonly arn: string;
  declare readonly cidr_block: string;
  declare readonly default_network_acl_id: string;
  declare readonly default_route_table_id: string;
  declare readonly default_security_group_id: string;
  declare readonly dhcp_options_id: string;
  declare readonly enable_dns_hostnames: boolean;
  declare readonly enable_dns_support: boolean;
  declare readonly instance_tenancy: string;
  declare readonly main_route_table_id: string;
  declare readonly owner_id: string;

  constructor(id: string, config: VpcConfig) {
    super('aws_vpc', id, config);
  }
}

/**
 * Configuration for aws_security_group
 */
export interface SecurityGroupConfig {
  name?: string;
  name_prefix?: string;
  description?: string;
  vpc_id: string | any;
  ingress?: IngressRule[];
  egress?: EgressRule[];
  tags?: Record<string, string>;
  [key: string]: any;
}

export interface IngressRule {
  description?: string;
  from_port?: number;
  to_port?: number;
  protocol: string;
  cidr_blocks?: string[];
  ipv6_cidr_blocks?: string[];
  security_groups?: string[];
  self?: boolean;
}

export interface EgressRule {
  description?: string;
  from_port?: number;
  to_port?: number;
  protocol: string;
  cidr_blocks?: string[];
  ipv6_cidr_blocks?: string[];
  security_groups?: string[];
  self?: boolean;
}

/**
 * AWS Security Group Resource
 */
export class SecurityGroup extends Resource {
  declare readonly arn: string;
  declare readonly name: string;
  declare readonly description: string;
  declare readonly owner_id: string;
  declare readonly vpc_id: string;

  constructor(id: string, config: SecurityGroupConfig) {
    super('aws_security_group', id, config);
  }
}

/**
 * Configuration for aws_subnet
 */
export interface SubnetConfig {
  vpc_id: string | any;
  cidr_block: string;
  availability_zone?: string;
  map_public_ip_on_launch?: boolean;
  tags?: Record<string, string>;
  [key: string]: any;
}

/**
 * AWS Subnet Resource
 */
export class Subnet extends Resource {
  declare readonly arn: string;
  declare readonly cidr_block: string;
  declare readonly availability_zone: string;
  declare readonly availability_zone_id: string;
  declare readonly vpc_id: string;
  declare readonly owner_id: string;

  constructor(id: string, config: SubnetConfig) {
    super('aws_subnet', id, config);
  }
}
