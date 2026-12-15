-- Events get a gallery (shown on the event details page) and lose registration.
ALTER TABLE "events" ADD COLUMN "images" TEXT[] DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "events" DROP COLUMN IF EXISTS "registration_deadline";

DROP TABLE IF EXISTS "event_participants";
