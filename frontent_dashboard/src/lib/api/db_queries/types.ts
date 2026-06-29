export interface BaseEntity {
  id: number;
}

export interface DatabaseBase extends BaseEntity {
  alias: string;
  dsn: string;
  min_size: number;
  max_size: number;
  description?: string;
}

export interface DatabaseOut extends DatabaseBase {
  query_count: number;
}

export interface DatabaseCreate {
  alias: string;
  dsn: string;
  min_size: number;
  max_size: number;
  description?: string;
}

export interface DatabaseUpdate {
  alias?: string;
  dsn?: string;
  min_size?: number;
  max_size?: number;
  description?: string;
}

export interface QueryBase extends BaseEntity {
  db_id: number;
  name: string;
  sql: string;
  cache_key: string;
  refresh_interval: number;
  cache_ttl: number;
  timeout_seconds: number;
  enable_cache: boolean;
  description?: string;
}

export interface QueryOut extends QueryBase {}

export interface QueryCreate {
  db_id: number;
  name: string;
  sql: string;
  cache_key: string;
  refresh_interval: number;
  cache_ttl: number;
  timeout_seconds: number;
  enable_cache: boolean;
  description?: string;
}

export interface QueryUpdate {
  name?: string;
  sql?: string;
  cache_key?: string;
  refresh_interval?: number;
  cache_ttl?: number;
  timeout_seconds: number;
  enable_cache?: boolean;
  description?: string;
}


export interface Pagination {
  skip: number;
  limit: number;
  total_count: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}


