ALTER TABLE "Collaboration"
ADD COLUMN "images" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE "Collaboration" AS collaboration
SET
    "logoUrl" = NULLIF(BTRIM(SPLIT_PART(collaboration."logoUrl", ',', 1)), ''),
    "images" = ARRAY(
        SELECT BTRIM(logo_url)
        FROM UNNEST(STRING_TO_ARRAY(collaboration."logoUrl", ',')) WITH ORDINALITY AS logos(logo_url, ordinal)
        WHERE ordinal > 1 AND BTRIM(logo_url) <> ''
    )
WHERE collaboration."logoUrl" LIKE '%,%';
