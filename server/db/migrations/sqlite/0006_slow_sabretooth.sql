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
	FOREIGN KEY (`bodyId`) REFERENCES `celestial_bodies`(`id`) ON UPDATE no action ON DELETE cascade
);
