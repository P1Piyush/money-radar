-- MoneyRadar Production MySQL Schema
-- Run this once against your Railway MySQL instance

-- Using the existing 'railway' database created by Railway
USE railway;

-- ─── Core opportunity table ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS opportunities (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title           VARCHAR(255) NOT NULL,
  category        VARCHAR(50)  NOT NULL,
  summary         TEXT         NOT NULL,
  difficulty      ENUM('easy','medium','hard','expert') NOT NULL DEFAULT 'medium',
  success_percent INT UNSIGNED NOT NULL DEFAULT 0 CHECK (success_percent BETWEEN 0 AND 100),
  min_earning     DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  max_earning     DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  currency        VARCHAR(10)  NOT NULL DEFAULT 'INR',
  capital_needed  DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  time_to_money   VARCHAR(100) NOT NULL DEFAULT 'Unknown',
  risk_level      ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  why_now         TEXT,
  quadrant        ENUM('goldmine','grind','pocket_money','skip') NOT NULL DEFAULT 'grind',
  is_stale        BOOLEAN      NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category   (category),
  INDEX idx_difficulty (difficulty),
  INDEX idx_risk_level (risk_level),
  INDEX idx_quadrant   (quadrant),
  INDEX idx_is_stale   (is_stale),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- ─── Step-by-step guide ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS opportunity_steps (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opportunity_id  INT UNSIGNED NOT NULL,
  step_number     INT UNSIGNED NOT NULL,
  title           VARCHAR(255) NOT NULL,
  description     TEXT         NOT NULL,
  INDEX idx_opp_id (opportunity_id),
  CONSTRAINT fk_steps_opp FOREIGN KEY (opportunity_id)
    REFERENCES opportunities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─── Evidence sources ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS opportunity_sources (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opportunity_id  INT UNSIGNED NOT NULL,
  url             TEXT         NOT NULL,
  credibility_score INT UNSIGNED NOT NULL DEFAULT 50 CHECK (credibility_score BETWEEN 0 AND 100),
  INDEX idx_opp_id (opportunity_id),
  CONSTRAINT fk_sources_opp FOREIGN KEY (opportunity_id)
    REFERENCES opportunities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─── Tags ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS opportunity_tags (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opportunity_id  INT UNSIGNED NOT NULL,
  tag             VARCHAR(100) NOT NULL,
  INDEX idx_opp_id (opportunity_id),
  INDEX idx_tag    (tag),
  CONSTRAINT fk_tags_opp FOREIGN KEY (opportunity_id)
    REFERENCES opportunities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─── Agent run logs ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS agent_runs (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_name          VARCHAR(100) NOT NULL,
  status              ENUM('success','failed','partial') NOT NULL DEFAULT 'partial',
  opportunities_found INT UNSIGNED NOT NULL DEFAULT 0,
  error_message       TEXT,
  started_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at         DATETIME,
  INDEX idx_agent_name (agent_name),
  INDEX idx_started_at (started_at)
) ENGINE=InnoDB;

-- ─── Per-run error details ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS agent_errors (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_run_id    INT UNSIGNED NOT NULL,
  error_message   TEXT         NOT NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_run_id (agent_run_id),
  CONSTRAINT fk_errors_run FOREIGN KEY (agent_run_id)
    REFERENCES agent_runs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─── User preferences ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_preferences (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  categories      JSON,
  risk_appetite   ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  currency        VARCHAR(10)  NOT NULL DEFAULT 'INR',
  last_seen_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Seed one default preferences row
INSERT IGNORE INTO user_preferences (id, categories, risk_appetite, currency)
VALUES (1, '["Investment","Freelance","Trend"]', 'medium', 'INR');

-- ─── Seen tracking ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_seen (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opportunity_id  INT UNSIGNED NOT NULL,
  seen_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_opp_id  (opportunity_id),
  INDEX idx_seen_at (seen_at),
  CONSTRAINT fk_seen_opp FOREIGN KEY (opportunity_id)
    REFERENCES opportunities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─── Bookmarks ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS opportunity_bookmarks (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opportunity_id  INT UNSIGNED NOT NULL UNIQUE,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_opp_id (opportunity_id),
  CONSTRAINT fk_bookmarks_opp FOREIGN KEY (opportunity_id)
    REFERENCES opportunities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─── Composite scoring ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS opportunity_scores (
  id                      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opportunity_id          INT UNSIGNED NOT NULL UNIQUE,
  market_saturation_score INT UNSIGNED NOT NULL DEFAULT 50 CHECK (market_saturation_score BETWEEN 0 AND 100),
  skill_barrier_score     INT UNSIGNED NOT NULL DEFAULT 50 CHECK (skill_barrier_score BETWEEN 0 AND 100),
  capital_risk_score      INT UNSIGNED NOT NULL DEFAULT 50 CHECK (capital_risk_score BETWEEN 0 AND 100),
  time_to_money_score     INT UNSIGNED NOT NULL DEFAULT 50 CHECK (time_to_money_score BETWEEN 0 AND 100),
  evidence_quality_score  INT UNSIGNED NOT NULL DEFAULT 50 CHECK (evidence_quality_score BETWEEN 0 AND 100),
  final_score             INT UNSIGNED NOT NULL DEFAULT 50 CHECK (final_score BETWEEN 0 AND 100),
  created_at              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_opp_id     (opportunity_id),
  INDEX idx_final_score(final_score),
  CONSTRAINT fk_scores_opp FOREIGN KEY (opportunity_id)
    REFERENCES opportunities(id) ON DELETE CASCADE
) ENGINE=InnoDB;
