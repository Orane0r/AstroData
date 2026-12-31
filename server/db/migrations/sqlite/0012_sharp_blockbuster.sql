PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_solar_system_bodies` (
	`objectId` integer PRIMARY KEY NOT NULL,
	`meanRadiusKm` real NOT NULL,
	`massKg` real,
	`volumeKm3` real,
	`densityGCm3` real NOT NULL,
	`gravityMS2` real NOT NULL,
	`averageTemperatureK` real,
	`sideralOrbitDays` real NOT NULL,
	`sideralRotationHours` real NOT NULL,
	`axialTiltDeg` real NOT NULL,
	`semimajorAxisKm` real DEFAULT 0 NOT NULL,
	`alternativeName` text,
	FOREIGN KEY (`objectId`) REFERENCES `catalog_objects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_solar_system_bodies`("objectId", "meanRadiusKm", "massKg", "volumeKm3", "densityGCm3", "gravityMS2", "averageTemperatureK", "sideralOrbitDays", "sideralRotationHours", "axialTiltDeg", "semimajorAxisKm", "alternativeName") SELECT "objectId", "meanRadiusKm", "massKg", "volumeKm3", "densityGCm3", "gravityMS2", "averageTemperatureK", "sideralOrbitDays", "sideralRotationHours", "axialTiltDeg", "semimajorAxisKm", "alternativeName" FROM `solar_system_bodies`;--> statement-breakpoint
DROP TABLE `solar_system_bodies`;--> statement-breakpoint
ALTER TABLE `__new_solar_system_bodies` RENAME TO `solar_system_bodies`;--> statement-breakpoint
PRAGMA foreign_keys=ON;