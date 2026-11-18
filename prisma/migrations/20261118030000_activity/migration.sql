CREATE TABLE "VisitorSession" (
 "id" TEXT PRIMARY KEY,
 "tokenHash" TEXT NOT NULL,
 "device" TEXT NOT NULL,
 "country" TEXT,
 "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "endedAt" TIMESTAMP(3)
);
CREATE INDEX "VisitorSession_lastSeenAt_idx" ON "VisitorSession"("lastSeenAt");
CREATE TABLE "ActivityEvent" (
 "id" TEXT PRIMARY KEY,
 "dedupeKey" TEXT NOT NULL,
 "sessionId" TEXT REFERENCES "VisitorSession"("id") ON DELETE CASCADE,
 "name" TEXT NOT NULL,
 "path" TEXT NOT NULL,
 "identifier" TEXT,
 "source" TEXT NOT NULL DEFAULT 'browser',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "ActivityEvent_dedupeKey_key" ON "ActivityEvent"("dedupeKey");
CREATE INDEX "ActivityEvent_createdAt_id_idx" ON "ActivityEvent"("createdAt","id");
CREATE INDEX "ActivityEvent_sessionId_createdAt_idx" ON "ActivityEvent"("sessionId","createdAt");
CREATE INDEX "ActivityEvent_name_createdAt_idx" ON "ActivityEvent"("name","createdAt");
