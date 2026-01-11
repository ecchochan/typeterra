import { Resource } from '../../core/resource';

/**
 * Configuration for aws_db_instance
 */
export interface DbInstanceConfig {
  allocated_storage?: number;
  storage_type?: string;
  engine: string;
  engine_version?: string;
  instance_class: string;
  db_name?: string;
  username?: string;
  password?: string;
  parameter_group_name?: string;
  skip_final_snapshot?: boolean;
  vpc_security_group_ids?: (string | any)[];
  db_subnet_group_name?: string | any;
  publicly_accessible?: boolean;
  multi_az?: boolean;
  tags?: Record<string, string>;
  [key: string]: any;
}

/**
 * AWS RDS DB Instance Resource
 */
export class DbInstance extends Resource {
  declare readonly address: string;
  declare readonly arn: string;
  declare readonly allocated_storage: number;
  declare readonly availability_zone: string;
  declare readonly backup_retention_period: number;
  declare readonly backup_window: string;
  declare readonly endpoint: string;
  declare readonly engine: string;
  declare readonly engine_version: string;
  declare readonly hosted_zone_id: string;
  declare readonly instance_class: string;
  declare readonly maintenance_window: string;
  declare readonly name: string;
  declare readonly port: number;
  declare readonly resource_id: string;
  declare readonly status: string;
  declare readonly username: string;

  constructor(id: string, config: DbInstanceConfig) {
    super('aws_db_instance', id, config);
  }
}

/**
 * Configuration for aws_db_subnet_group
 */
export interface DbSubnetGroupConfig {
  name?: string;
  name_prefix?: string;
  subnet_ids: (string | any)[];
  tags?: Record<string, string>;
  [key: string]: any;
}

/**
 * AWS RDS DB Subnet Group Resource
 */
export class DbSubnetGroup extends Resource {
  declare readonly arn: string;
  declare readonly name: string;
  declare readonly subnet_ids: string[];

  constructor(id: string, config: DbSubnetGroupConfig) {
    super('aws_db_subnet_group', id, config);
  }
}
