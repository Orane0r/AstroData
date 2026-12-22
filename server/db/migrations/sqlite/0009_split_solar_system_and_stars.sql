-- The old single table is split into a shared `catalog_objects` table plus
-- family tables (`solar_system_bodies`, `stars`) and re-seeded from `server/data`.
PRAGMA foreign_keys=OFF;--> statement-breakpoint
DROP TABLE `planet_rings`;--> statement-breakpoint
DROP TABLE `celestial_bodies`;--> statement-breakpoint
CREATE TABLE `catalog_objects` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`parentId` integer,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`type` text NOT NULL,
	`imageUrl` text,
	`wikipedia` text,
	FOREIGN KEY (`parentId`) REFERENCES `catalog_objects`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `catalog_objects_slug_unique` ON `catalog_objects` (`slug`);--> statement-breakpoint
CREATE TABLE `planet_rings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bodyId` integer NOT NULL,
	`name` text NOT NULL,
	`innerRadiusKm` real NOT NULL,
	`outerRadiusKm` real NOT NULL,
	`thickness` text,
	`opticalDepth` text,
	`albedo` text,
	`surfaceDensity` text,
	`eccentricity` text,
	`inclination` text,
	`notes` text,
	FOREIGN KEY (`bodyId`) REFERENCES `solar_system_bodies`(`objectId`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `solar_system_bodies` (
	`objectId` integer PRIMARY KEY NOT NULL,
	`meanRadiusKm` real NOT NULL,
	`massKg` real,
	`volumeKm3` real,
	`densityGCm3` real NOT NULL,
	`gravityMS2` real NOT NULL,
	`averageTemperatureK` real NOT NULL,
	`sideralOrbitDays` real NOT NULL,
	`sideralRotationHours` real NOT NULL,
	`axialTiltDeg` real NOT NULL,
	`semimajorAxisKm` real DEFAULT 0 NOT NULL,
	`alternativeName` text,
	FOREIGN KEY (`objectId`) REFERENCES `catalog_objects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `stars` (
	`objectId` integer PRIMARY KEY NOT NULL,
	`inSolarSystem` integer DEFAULT false NOT NULL,
	`hygId` integer NOT NULL,
	`hip` integer,
	`hd` integer,
	`hr` integer,
	`gliese` text,
	`bayer` text,
	`flamsteed` integer,
	`constellation` text,
	`raDeg` real NOT NULL,
	`decDeg` real NOT NULL,
	`distancePc` real,
	`pmRaMasYr` real,
	`pmDecMasYr` real,
	`radialVelocityKmS` real,
	`apparentMag` real NOT NULL,
	`absoluteMag` real NOT NULL,
	`luminositySolar` real NOT NULL,
	`spectralType` text,
	`colorIndexBv` real,
	`temperatureK` real,
	`radiusSolar` real,
	`massSolar` real,
	`variableDesignation` text,
	`varMinMag` real,
	`varMaxMag` real,
	FOREIGN KEY (`objectId`) REFERENCES `catalog_objects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stars_hygId_unique` ON `stars` (`hygId`);--> statement-breakpoint
PRAGMA foreign_keys=ON;