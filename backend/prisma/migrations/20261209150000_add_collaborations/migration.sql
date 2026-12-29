CREATE TABLE "Collaboration" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "logoUrl" TEXT,
    "images" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "partneredEvents" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "websiteUrl" TEXT,
    "date" TIMESTAMP(3),
    "displayOrder" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Collaboration_pkey" PRIMARY KEY ("id")
);

UPDATE "Collaboration" AS collaboration
SET
    "logoUrl" = NULLIF(BTRIM(SPLIT_PART(collaboration."logoUrl", ',', 1)), ''),
    "images" = ARRAY(
        SELECT BTRIM(logo_url)
        FROM UNNEST(STRING_TO_ARRAY(collaboration."logoUrl", ',')) WITH ORDINALITY AS logos(logo_url, ordinal)
        WHERE ordinal > 1 AND BTRIM(logo_url) <> ''
    )
WHERE collaboration."logoUrl" LIKE '%,%';
