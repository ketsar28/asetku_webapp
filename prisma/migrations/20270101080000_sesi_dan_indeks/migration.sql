-- AlterTable
ALTER TABLE `users` ADD COLUMN `must_change_password` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `token_version` INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX `asset_logs_timestamp_idx` ON `asset_logs`(`timestamp`);

-- CreateIndex
CREATE INDEX `loan_requests_group_no_idx` ON `loan_requests`(`group_no`);

-- CreateIndex
CREATE INDEX `loan_requests_created_at_idx` ON `loan_requests`(`created_at`);

-- CreateIndex
CREATE INDEX `transactions_asset_id_idx` ON `transactions`(`asset_id`);

-- CreateIndex
CREATE INDEX `transactions_source_ref_no_idx` ON `transactions`(`source`, `ref_no`);

