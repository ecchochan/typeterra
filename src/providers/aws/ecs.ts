import { Resource } from '../../core/resource';

/**
 * Configuration for aws_ecs_cluster
 */
export interface ClusterConfig {
  name?: string;
  tags?: Record<string, string>;
  setting?: {
    name: string;
    value: string;
  }[];
  configuration?: {
    execute_command_configuration?: {
      logging?: string;
    };
  };
  [key: string]: any;
}

/**
 * AWS ECS Cluster Resource
 */
export class Cluster extends Resource {
  declare readonly arn: string;
  declare readonly name: string;

  constructor(id: string, config: ClusterConfig = {}) {
    super('aws_ecs_cluster', id, config);
  }
}

/**
 * Configuration for aws_ecs_service
 */
export interface ServiceConfig {
  name?: string;
  cluster: string | any;
  task_definition?: string | any;
  desired_count?: number;
  launch_type?: 'EC2' | 'FARGATE' | 'EXTERNAL';
  platform_version?: string;
  scheduling_strategy?: 'REPLICA' | 'DAEMON';
  deployment_maximum_percent?: number;
  deployment_minimum_healthy_percent?: number;
  enable_ecs_managed_tags?: boolean;
  enable_execute_command?: boolean;
  load_balancer?: {
    target_group_arn?: string | any;
    container_name: string;
    container_port: number;
  }[];
  network_configuration?: {
    subnets: (string | any)[];
    security_groups?: (string | any)[];
    assign_public_ip?: boolean;
  };
  tags?: Record<string, string>;
  [key: string]: any;
}

/**
 * AWS ECS Service Resource
 */
export class Service extends Resource {
  declare readonly name: string;
  declare readonly cluster: string;
  declare readonly desired_count: number;
  declare readonly launch_type: string;

  constructor(id: string, config: ServiceConfig) {
    super('aws_ecs_service', id, config);
  }
}

/**
 * Configuration for aws_ecs_task_definition
 */
export interface TaskDefinitionConfig {
  family: string;
  container_definitions: string | any;
  task_role_arn?: string | any;
  execution_role_arn?: string | any;
  network_mode?: 'bridge' | 'host' | 'awsvpc' | 'none';
  requires_compatibilities?: ('EC2' | 'FARGATE')[];
  cpu?: string;
  memory?: string;
  tags?: Record<string, string>;
  [key: string]: any;
}

/**
 * AWS ECS Task Definition Resource
 */
export class TaskDefinition extends Resource {
  declare readonly arn: string;
  declare readonly family: string;
  declare readonly revision: number;

  constructor(id: string, config: TaskDefinitionConfig) {
    super('aws_ecs_task_definition', id, config);
  }
}
