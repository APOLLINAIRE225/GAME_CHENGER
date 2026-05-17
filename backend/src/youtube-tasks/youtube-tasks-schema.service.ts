import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class YouTubeTasksSchemaService implements OnModuleInit {
  private readonly logger = new Logger(YouTubeTasksSchemaService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit() {
    await this.dataSource.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS youtube_tasks (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        title character varying NOT NULL,
        description text,
        youtube_url character varying NOT NULL,
        thumbnail_url character varying(500),
        reward_amount numeric(14,2) NOT NULL DEFAULT 0,
        verification_type character varying NOT NULL DEFAULT 'secret_code',
        secret_code_hash character varying NOT NULL,
        secret_code_admin_value character varying(120),
        status character varying NOT NULL DEFAULT 'draft',
        starts_at TIMESTAMPTZ,
        ends_at TIMESTAMPTZ,
        max_claims integer,
        max_attempts_per_user integer NOT NULL DEFAULT 3,
        min_seconds_before_verify integer NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS youtube_task_claims (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        task_id uuid NOT NULL,
        user_id uuid NOT NULL,
        status character varying NOT NULL DEFAULT 'pending',
        attempt_count integer NOT NULL DEFAULT 0,
        open_token character varying(120),
        device_fingerprint_open character varying(64),
        device_fingerprint_claim character varying(64),
        open_context jsonb,
        verify_context jsonb,
        behavior_metrics jsonb,
        opened_ip character varying(64),
        claim_ip character varying(64),
        heartbeat_count integer NOT NULL DEFAULT 0,
        first_heartbeat_at TIMESTAMPTZ,
        last_heartbeat_at TIMESTAMPTZ,
        behavior_score integer,
        risk_score integer,
        risk_status character varying(32),
        risk_reasons jsonb,
        review_required boolean NOT NULL DEFAULT false,
        cooling_until TIMESTAMPTZ,
        opened_at TIMESTAMPTZ,
        verified_at TIMESTAMPTZ,
        rewarded_at TIMESTAMPTZ,
        revoked_at TIMESTAMPTZ,
        revocation_reason character varying(255),
        submitted_code character varying(120),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT uq_youtube_task_claims_task_user UNIQUE (task_id, user_id),
        CONSTRAINT fk_youtube_task_claims_task FOREIGN KEY (task_id) REFERENCES youtube_tasks(id) ON DELETE CASCADE,
        CONSTRAINT fk_youtube_task_claims_user FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE
      )
    `);

    await this.dataSource.query(`
      ALTER TABLE youtube_tasks
      ADD COLUMN IF NOT EXISTS secret_code_admin_value character varying(120),
      ADD COLUMN IF NOT EXISTS thumbnail_url character varying(500),
      ADD COLUMN IF NOT EXISTS max_claims integer,
      ADD COLUMN IF NOT EXISTS max_attempts_per_user integer NOT NULL DEFAULT 3,
      ADD COLUMN IF NOT EXISTS min_seconds_before_verify integer NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    `);

    await this.dataSource.query(`
      ALTER TABLE youtube_task_claims
      ADD COLUMN IF NOT EXISTS open_token character varying(120),
      ADD COLUMN IF NOT EXISTS device_fingerprint_open character varying(64),
      ADD COLUMN IF NOT EXISTS device_fingerprint_claim character varying(64),
      ADD COLUMN IF NOT EXISTS open_context jsonb,
      ADD COLUMN IF NOT EXISTS verify_context jsonb,
      ADD COLUMN IF NOT EXISTS behavior_metrics jsonb,
      ADD COLUMN IF NOT EXISTS opened_ip character varying(64),
      ADD COLUMN IF NOT EXISTS claim_ip character varying(64),
      ADD COLUMN IF NOT EXISTS heartbeat_count integer NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS first_heartbeat_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS last_heartbeat_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS behavior_score integer,
      ADD COLUMN IF NOT EXISTS risk_score integer,
      ADD COLUMN IF NOT EXISTS risk_status character varying(32),
      ADD COLUMN IF NOT EXISTS risk_reasons jsonb,
      ADD COLUMN IF NOT EXISTS review_required boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS cooling_until TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS revocation_reason character varying(255),
      ADD COLUMN IF NOT EXISTS submitted_code character varying(120),
      ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    `);

    await this.dataSource.query(`
      CREATE INDEX IF NOT EXISTS idx_youtube_tasks_status_starts_ends
      ON youtube_tasks (status, starts_at, ends_at)
    `);

    await this.dataSource.query(`
      CREATE INDEX IF NOT EXISTS idx_youtube_task_claims_task_id
      ON youtube_task_claims (task_id)
    `);

    await this.dataSource.query(`
      CREATE INDEX IF NOT EXISTS idx_youtube_task_claims_user_id
      ON youtube_task_claims (user_id)
    `);

    this.logger.log('YouTube task schema ready');
  }
}
