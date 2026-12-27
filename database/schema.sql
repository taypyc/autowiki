CREATE SCHEMA IF NOT EXISTS `autowiki_db`
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `autowiki_db`;

CREATE TABLE IF NOT EXISTS `makes` (
    `id` CHAR(36) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `country` VARCHAR(100) NULL DEFAULT NULL,
    `founded_year` INT NULL DEFAULT NULL,
    `logo_url` TEXT NULL DEFAULT NULL,
    `summary` TEXT NULL DEFAULT NULL,
    `wikidata_qid` VARCHAR(32) NULL DEFAULT NULL,
    `wikipedia_url` TEXT NULL DEFAULT NULL,
    `source_license` VARCHAR(100) NOT NULL DEFAULT 'CC0 / CC BY-SA 4.0',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `uq_makes_slug` (`slug` ASC),
    UNIQUE INDEX `uq_makes_wikidata_qid` (`wikidata_qid` ASC),
    INDEX `idx_makes_name` (`name` ASC)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `models` (
    `id` CHAR(36) NOT NULL,
    `make_id` CHAR(36) NOT NULL,
    `slug` VARCHAR(160) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `body_style` VARCHAR(80) NULL DEFAULT NULL,
    `segment` VARCHAR(80) NULL DEFAULT NULL,
    `summary` TEXT NULL DEFAULT NULL,
    `wikidata_qid` VARCHAR(32) NULL DEFAULT NULL,
    `wikipedia_url` TEXT NULL DEFAULT NULL,
    `source_license` VARCHAR(100) NOT NULL DEFAULT 'CC0 / CC BY-SA 4.0',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `uq_models_make_slug` (`make_id` ASC, `slug` ASC),
    UNIQUE INDEX `uq_models_wikidata_qid` (`wikidata_qid` ASC),
    INDEX `idx_models_make_id` (`make_id` ASC),
    CONSTRAINT `fk_models_make_id`
        FOREIGN KEY (`make_id`)
        REFERENCES `makes` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `generations` (
    `id` CHAR(36) NOT NULL,
    `model_id` CHAR(36) NOT NULL,
    `slug` VARCHAR(200) NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `year_start` INT NULL DEFAULT NULL,
    `year_end` INT NULL DEFAULT NULL,
    `body_style` VARCHAR(80) NULL DEFAULT NULL,
    `fuel_type` VARCHAR(80) NULL DEFAULT NULL,
    `power_kw` INT NULL DEFAULT NULL,
    `co2_g_km` INT NULL DEFAULT NULL,
    `summary` TEXT NULL DEFAULT NULL,
    `specs` JSON NOT NULL,
    `wikidata_qid` VARCHAR(32) NULL DEFAULT NULL,
    `wikipedia_url` TEXT NULL DEFAULT NULL,
    `source` VARCHAR(64) NOT NULL DEFAULT 'wikidata',
    `source_license` VARCHAR(100) NOT NULL DEFAULT 'CC BY-SA 4.0',
    `attribution_text` TEXT NULL DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `uq_generations_slug` (`slug` ASC),
    UNIQUE INDEX `uq_generations_wikidata_qid` (`wikidata_qid` ASC),
    INDEX `idx_generations_model_id` (`model_id` ASC),
    INDEX `idx_generations_year_start` (`year_start` ASC),
    INDEX `idx_generations_fuel_type` (`fuel_type` ASC),
    CONSTRAINT `fk_generations_model_id`
        FOREIGN KEY (`model_id`)
        REFERENCES `models` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vehicle_media` (
    `id` CHAR(36) NOT NULL,
    `generation_id` CHAR(36) NOT NULL,
    `image_url` TEXT NOT NULL,
    `thumb_url` TEXT NULL DEFAULT NULL,
    `caption` TEXT NULL DEFAULT NULL,
    `author` VARCHAR(255) NULL DEFAULT NULL,
    `license` VARCHAR(100) NOT NULL DEFAULT 'CC BY-SA 4.0',
    `source_url` TEXT NULL DEFAULT NULL,
    `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_vehicle_media_generation_id` (`generation_id` ASC),
    CONSTRAINT `fk_vehicle_media_generation_id`
        FOREIGN KEY (`generation_id`)
        REFERENCES `generations` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
    `id` CHAR(36) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `password_hash` TEXT NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `uq_users_email` (`email` ASC)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `comments` (
    `id` CHAR(36) NOT NULL,
    `entity_type` VARCHAR(32) NOT NULL DEFAULT 'global',
    `entity_id` CHAR(36) NULL DEFAULT NULL,
    `parent_id` CHAR(36) NULL DEFAULT NULL,
    `user_id` CHAR(36) NULL DEFAULT NULL,
    `author` VARCHAR(100) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `home_page` TEXT NULL DEFAULT NULL,
    `title` TEXT NOT NULL,
    `votes` INT NOT NULL DEFAULT 0,
    `attachment_name` VARCHAR(255) NULL DEFAULT NULL,
    `attachment_type` VARCHAR(64) NULL DEFAULT NULL,
    `attachment_size` INT NULL DEFAULT NULL,
    `attachment_data` MEDIUMTEXT NULL DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    INDEX `idx_comments_parent_id` (`parent_id` ASC),
    INDEX `idx_comments_user_id` (`user_id` ASC),
    INDEX `idx_comments_created_at` (`created_at` DESC),
    INDEX `idx_comments_entity` (`entity_type` ASC, `entity_id` ASC, `created_at` DESC),
    CONSTRAINT `fk_comments_parent_id`
        FOREIGN KEY (`parent_id`)
        REFERENCES `comments` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT `fk_comments_user_id`
        FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `comment_votes` (
    `id` CHAR(36) NOT NULL,
    `comment_id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `delta` INT NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE INDEX `uq_comment_votes_comment_user` (`comment_id` ASC, `user_id` ASC),
    INDEX `idx_comment_votes_user_id` (`user_id` ASC),
    CONSTRAINT `fk_comment_votes_comment_id`
        FOREIGN KEY (`comment_id`)
        REFERENCES `comments` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT `fk_comment_votes_user_id`
        FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
