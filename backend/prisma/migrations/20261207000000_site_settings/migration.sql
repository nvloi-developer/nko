-- Site settings (one row): contacts, social links, homepage numbers — edited in the CMS.
CREATE TABLE "site_settings" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "hotline" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "hours" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "license" TEXT NOT NULL,
    "zalo" TEXT,
    "messenger" TEXT,
    "facebook" TEXT,
    "kakao" TEXT,
    "hero_stats" TEXT[] NOT NULL,
    "band_stats" TEXT[] NOT NULL,
    "updated_by" UUID,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "site_settings_single_row" CHECK ("id" = 1),
    CONSTRAINT "site_settings_hero_4" CHECK (cardinality("hero_stats") = 4),
    CONSTRAINT "site_settings_band_4" CHECK (cardinality("band_stats") = 4)
);
ALTER TABLE "site_settings" ENABLE ROW LEVEL SECURITY;

-- Today's hard-coded values, so the website looks the same until staff edit them.
INSERT INTO "site_settings" ("id", "hotline", "email", "hours", "address", "license", "zalo", "messenger", "facebook", "kakao", "hero_stats", "band_stats")
VALUES (1, '1900 6868', 'tuvan@nko.vn', '8:00–22:00', 'Tầng X, Tòa nhà ABC, Q.1, TP.HCM', 'GP tư vấn du học số: ......./SGDĐT',
        'https://zalo.me/', 'https://m.me/', 'https://www.facebook.com/', 'https://www.kakaocorp.com/',
        ARRAY['98%', '600+', '50+', '8–22h'], ARRAY['75.000+', '98%', '600+', '50+']);

-- New permission pair (also upserted by the seed).
INSERT INTO "permissions" ("code", "resource", "action", "sort_order") VALUES
  ('setting:read', 'setting', 'read', 100),
  ('setting:update', 'setting', 'update', 101)
ON CONFLICT ("code") DO NOTHING;
