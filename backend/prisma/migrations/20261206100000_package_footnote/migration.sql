-- Line under each service package's button, editable in the CMS (was a fixed site text).
ALTER TABLE "service_package_translations" ADD COLUMN "footnote" TEXT;

-- Keep today's text for existing packages.
UPDATE "service_package_translations" SET "footnote" = CASE "locale"
  WHEN 'vi' THEN 'Tư vấn & đánh giá hồ sơ miễn phí'
  WHEN 'ko' THEN '무료 상담 및 서류 평가'
  WHEN 'en' THEN 'Free advice & profile review'
END;
