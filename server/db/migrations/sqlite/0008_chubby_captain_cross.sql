-- `axialTilt` becomes NOT NULL, but the previous mapper wrote NULL for a 0°
-- tilt, so the copy backfills those rows. Re-seeded from `server/data` anyway.
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_celestial_bodies` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`parentId` integer,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`type` text NOT NULL,
	`meanRadius` integer NOT NULL,
	`massValue` real,
	`massExponent` integer,
	`volumeValue` real,
	`volumeExponent` integer,
	`density` real NOT NULL,
	`gravity` real NOT NULL,
	`averageTemperature` integer NOT NULL,
	`sideralOrbit` real NOT NULL,
	`sideralRotation` real NOT NULL,
	`axialTilt` real NOT NULL,
	`semimajorAxis` real DEFAULT 0 NOT NULL,
	`alternativeName` text,
	`imageUrl` text,
	`wikipedia` text,
	FOREIGN KEY (`parentId`) REFERENCES `celestial_bodies`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_celestial_bodies`("id", "parentId", "name", "slug", "type", "meanRadius", "massValue", "massExponent", "volumeValue", "volumeExponent", "density", "gravity", "averageTemperature", "sideralOrbit", "sideralRotation", "axialTilt", "semimajorAxis", "alternativeName", "imageUrl", "wikipedia") SELECT "id", "parentId", "name", "slug", "type", "meanRadius", "massValue", "massExponent", "volumeValue", "volumeExponent", "density", "gravity", "averageTemperature", "sideralOrbit", "sideralRotation", COALESCE("axialTilt", 0), "semimajorAxis", "alternativeName", "imageUrl", "wikipedia" FROM `celestial_bodies`;--> statement-breakpoint
DROP TABLE `celestial_bodies`;--> statement-breakpoint
ALTER TABLE `__new_celestial_bodies` RENAME TO `celestial_bodies`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `celestial_bodies_slug_unique` ON `celestial_bodies` (`slug`);