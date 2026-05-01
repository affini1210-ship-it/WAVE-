-- ============================================================
-- WAVE — SCHEMA DO BANCO DE DADOS
-- ============================================================
-- COMO USAR:
-- 1. Abra o HeidiSQL e conecte no seu MySQL/MariaDB
-- 2. Crie um database chamado `wave` (ou o nome que escolheu no .env)
-- 3. Selecione o database criado
-- 4. Vá em Arquivo > Carregar arquivo SQL > selecione este arquivo
-- 5. Execute (F9)
-- ============================================================

CREATE DATABASE IF NOT EXISTS `wave`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `wave`;

-- ============================================================
-- USUÁRIOS DO SITE
-- ============================================================
-- O `id` desta tabela é a identidade pública do jogador.
-- Os IDs definidos em .env (ADMIN_IDS=1,2,3,4,5) recebem privilégios admin.
-- ============================================================
DROP TABLE IF EXISTS `wave_users`;
CREATE TABLE `wave_users` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(64) NOT NULL UNIQUE,
  `display_name` VARCHAR(64) DEFAULT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `email` VARCHAR(128) DEFAULT NULL,
  `discord_id` VARCHAR(32) DEFAULT NULL,
  `avatar_url` VARCHAR(255) DEFAULT NULL,
  `role` ENUM('player', 'mod', 'admin', 'owner') NOT NULL DEFAULT 'player',
  `is_banned` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_login` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_username` (`username`),
  KEY `idx_discord` (`discord_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- ATUALIZAÇÕES (CHANGELOG)
-- ============================================================
DROP TABLE IF EXISTS `wave_update_items`;
DROP TABLE IF EXISTS `wave_updates`;

CREATE TABLE `wave_updates` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `subtitle` VARCHAR(255) DEFAULT NULL,
  `update_date` DATE NOT NULL,
  `is_new` TINYINT(1) NOT NULL DEFAULT 1,
  `published` TINYINT(1) NOT NULL DEFAULT 1,
  `author_id` INT(11) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_date` (`update_date` DESC),
  KEY `idx_author` (`author_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `wave_update_items` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `update_id` INT(11) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `type` ENUM('NOVIDADE', 'MELHORIA', 'CORREÇÃO', 'AJUSTE') NOT NULL DEFAULT 'NOVIDADE',
  `description` TEXT NOT NULL,
  `sort_order` INT(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_update` (`update_id`),
  CONSTRAINT `fk_update_items` FOREIGN KEY (`update_id`)
    REFERENCES `wave_updates` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- LOJA — PRODUTOS
-- ============================================================
DROP TABLE IF EXISTS `wave_products`;
CREATE TABLE `wave_products` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `price` DECIMAL(10, 2) NOT NULL,
  `category` VARCHAR(64) DEFAULT 'geral',
  `image_url` VARCHAR(255) DEFAULT NULL,
  `featured` TINYINT(1) NOT NULL DEFAULT 0,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `stock` INT(11) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_category` (`category`),
  KEY `idx_active` (`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- CRONOGRAMA — EVENTOS
-- ============================================================
DROP TABLE IF EXISTS `wave_events`;
CREATE TABLE `wave_events` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `subtitle` VARCHAR(255) DEFAULT NULL,
  `description` TEXT,
  `event_date` DATE NOT NULL,
  `start_time` TIME DEFAULT NULL,
  `end_time` TIME DEFAULT NULL,
  `prize_text` VARCHAR(128) DEFAULT NULL,
  `prize_amount` DECIMAL(10, 2) DEFAULT NULL,
  `type` ENUM('classificatoria', 'eliminatoria', 'final', 'daily', 'highlight') NOT NULL DEFAULT 'classificatoria',
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_date` (`event_date`),
  KEY `idx_type` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- ESTATÍSTICAS DO SERVIDOR
-- ============================================================
-- Tabela de uma única linha, atualizada por cron/worker do servidor de jogo.
-- ============================================================
DROP TABLE IF EXISTS `wave_server_stats`;
CREATE TABLE `wave_server_stats` (
  `id` INT(11) NOT NULL DEFAULT 1,
  `online_players` INT(11) NOT NULL DEFAULT 0,
  `peak_players_today` INT(11) NOT NULL DEFAULT 0,
  `total_accounts` INT(11) NOT NULL DEFAULT 0,
  `events_count` INT(11) NOT NULL DEFAULT 0,
  `uptime_percent` DECIMAL(5, 2) NOT NULL DEFAULT 99.00,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- RANKINGS
-- ============================================================
DROP TABLE IF EXISTS `wave_rankings`;
CREATE TABLE `wave_rankings` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `user_id` INT(11) NOT NULL,
  `player_name` VARCHAR(64) NOT NULL,
  `clan` VARCHAR(64) DEFAULT NULL,
  `kills` INT(11) NOT NULL DEFAULT 0,
  `deaths` INT(11) NOT NULL DEFAULT 0,
  `wins` INT(11) NOT NULL DEFAULT 0,
  `matches` INT(11) NOT NULL DEFAULT 0,
  `avg_position` DECIMAL(5, 2) DEFAULT NULL,
  `rating` INT(11) NOT NULL DEFAULT 0,
  `category` ENUM('ranqueada', 'evento', 'solo_duo', 'squad') NOT NULL DEFAULT 'ranqueada',
  `stage` ENUM('1', '2', 'final') NOT NULL DEFAULT '1',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rating` (`rating` DESC),
  KEY `idx_category_stage` (`category`, `stage`),
  KEY `idx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- LEADERBOARD (Win Rate + KD + Posição + Kills/Partida)
-- ============================================================
DROP TABLE IF EXISTS `wave_leaderboard`;
CREATE TABLE `wave_leaderboard` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `user_id` INT(11) NOT NULL UNIQUE,
  `player_name` VARCHAR(64) NOT NULL,
  `clan` VARCHAR(64) DEFAULT NULL,
  `total_matches` INT(11) NOT NULL DEFAULT 0,
  `total_wins` INT(11) NOT NULL DEFAULT 0,
  `total_kills` INT(11) NOT NULL DEFAULT 0,
  `total_deaths` INT(11) NOT NULL DEFAULT 0,
  `avg_position` DECIMAL(5, 2) DEFAULT NULL,
  `final_rating` DECIMAL(8, 2) NOT NULL DEFAULT 0,
  `last_match_at` DATETIME DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rating` (`final_rating` DESC),
  KEY `idx_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- LOG DE AÇÕES ADMIN (auditoria)
-- ============================================================
DROP TABLE IF EXISTS `wave_admin_log`;
CREATE TABLE `wave_admin_log` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `admin_id` INT(11) NOT NULL,
  `action` VARCHAR(64) NOT NULL,
  `target_type` VARCHAR(64) DEFAULT NULL,
  `target_id` INT(11) DEFAULT NULL,
  `details` TEXT,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_admin` (`admin_id`),
  KEY `idx_action` (`action`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- DADOS INICIAIS DE EXEMPLO (você pode remover depois)
-- ============================================================
-- Stats inicial
INSERT INTO `wave_server_stats` (`id`, `online_players`, `total_accounts`, `events_count`, `uptime_percent`)
VALUES (1, 0, 0, 0, 99.90)
ON DUPLICATE KEY UPDATE id = id;

-- Atualização de boas-vindas
INSERT INTO `wave_updates` (`id`, `title`, `subtitle`, `update_date`, `is_new`, `published`, `author_id`)
VALUES (1, 'Lançamento da WAVE', 'O início de uma nova era PvP', CURDATE(), 1, 1, 1);

INSERT INTO `wave_update_items` (`update_id`, `category`, `type`, `description`, `sort_order`) VALUES
(1, 'GERAL', 'NOVIDADE', 'Servidor WAVE oficialmente no ar com sistema PvP de nova geração.', 1),
(1, 'COMBATE', 'NOVIDADE', 'Hitbox precisa e tickrate elevado para registro de dano em tempo real.', 2),
(1, 'EVENTOS', 'NOVIDADE', 'Cronograma semanal com torneios, daily e a Grande Final.', 3),
(1, 'ANTI-CHEAT', 'MELHORIA', 'Sistema de detecção em tempo real ativo desde o lançamento.', 4);

-- Eventos de exemplo (semana atual)
INSERT INTO `wave_events` (`title`, `subtitle`, `description`, `event_date`, `start_time`, `end_time`, `prize_text`, `prize_amount`, `type`) VALUES
('1ª ETAPA', 'Fase Classificatória', 'Equipes de 3 a 5 jogadores. 300 pontos para avançar.', CURDATE(), '21:00:00', '23:59:59', 'Pontos para classificação', NULL, 'classificatoria'),
('2ª ETAPA', 'Fase Eliminatória', 'Pontos corridos. Top 20 avançam para a final.', DATE_ADD(CURDATE(), INTERVAL 1 DAY), '19:00:00', '23:00:00', 'Vaga na final', NULL, 'eliminatoria'),
('GRANDE FINAL', 'A batalha pelo título', 'Os 20 melhores times se enfrentam pelo título de campeão.', DATE_ADD(CURDATE(), INTERVAL 3 DAY), '14:00:00', '19:00:00', 'R$ 10.000 em prêmios', 10000.00, 'final');

-- ============================================================
-- USUÁRIOS DE EXEMPLO
-- ============================================================
-- ATENÇÃO: a senha real será gerada quando você rodar `npm run init-db`.
-- Estas linhas servem apenas para reservar os IDs 1-5 como admins.
-- Após rodar init-db, faça login e troque as senhas.
-- ============================================================
-- (Os usuários serão criados pelo init-db.js com senha hash gerada corretamente)
