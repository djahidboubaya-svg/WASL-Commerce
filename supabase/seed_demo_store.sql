-- WASL Commerce — Demo Store Seed Script
-- Run this once in Supabase SQL Editor to create a complete Algerian COD demo store
-- accessible publicly at /s/wasl-demo (attached to the first registered merchant).

DO $$
DECLARE
  v_merchant_id UUID;
  v_store_id UUID;
  v_cat_elec UUID;
  v_cat_fashion UUID;
  v_cat_home UUID;
  v_prod_1 UUID;
  v_prod_2 UUID;
  v_prod_3 UUID;
  v_wh_id UUID;
  v_w TEXT;
BEGIN
  SELECT id INTO v_merchant_id
  FROM public.merchants
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_merchant_id IS NULL THEN
    RAISE EXCEPTION 'No merchant found. Please register at least one merchant account first.';
  END IF;

  -- 1. Create or reuse Demo Store (/s/wasl-demo)
  INSERT INTO public.stores (
    merchant_id, name, slug, description, contact_phone, status
  )
  VALUES (
    v_merchant_id,
    'متجر وصل التجريبي — WASL Demo',
    'wasl-demo',
    'متجر عرض رسمي لمنصة WASL Commerce — الدفع عند الاستلام عبر 58 ولاية جزائرية.',
    '0550123456',
    'active'
  )
  ON CONFLICT (slug) DO UPDATE SET status = 'active'
  RETURNING id INTO v_store_id;

  -- 2. Categories
  INSERT INTO public.product_categories (merchant_id, store_id, name_ar, name_fr, slug, sort_order)
  VALUES (v_merchant_id, v_store_id, 'إلكترونيات وإكسسوارات', 'Électronique & Accessoires', 'demo-electronics', 1)
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_cat_elec
  FROM public.product_categories
  WHERE merchant_id = v_merchant_id AND slug = 'demo-electronics'
  LIMIT 1;

  INSERT INTO public.product_categories (merchant_id, store_id, name_ar, name_fr, slug, sort_order)
  VALUES (v_merchant_id, v_store_id, 'أزياء وساعات', 'Mode & Montres', 'demo-fashion', 2)
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_cat_fashion
  FROM public.product_categories
  WHERE merchant_id = v_merchant_id AND slug = 'demo-fashion'
  LIMIT 1;

  INSERT INTO public.product_categories (merchant_id, store_id, name_ar, name_fr, slug, sort_order)
  VALUES (v_merchant_id, v_store_id, 'المنزل والمطبخ', 'Maison & Cuisine', 'demo-home', 3)
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_cat_home
  FROM public.product_categories
  WHERE merchant_id = v_merchant_id AND slug = 'demo-home'
  LIMIT 1;

  -- 3. Products
  INSERT INTO public.products (
    merchant_id, store_id, category_id, name_ar, name_fr, slug,
    description_ar, description_fr, sku, regular_price_dzd, promo_price_dzd, cost_price_dzd,
    is_available, is_featured
  )
  VALUES (
    v_merchant_id, v_store_id, v_cat_elec,
    'سماعات بلوتوث لاسلكية Pro',
    'Écouteurs Bluetooth Pro',
    'demo-wireless-earbuds',
    'صوت نقي مع عزل للضوضاء وبطارية تدوم 24 ساعة. الدفع عند الاستلام في 58 ولاية.',
    'Son clair avec réduction de bruit et 24h d''autonomie. Paiement à la livraison.',
    'DEMO-EAR-01', 4900, 3900, 2200, TRUE, TRUE
  )
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_prod_1 FROM public.products WHERE store_id = v_store_id AND slug = 'demo-wireless-earbuds' LIMIT 1;

  INSERT INTO public.products (
    merchant_id, store_id, category_id, name_ar, name_fr, slug,
    description_ar, description_fr, sku, regular_price_dzd, promo_price_dzd, cost_price_dzd,
    is_available, is_featured
  )
  VALUES (
    v_merchant_id, v_store_id, v_cat_fashion,
    'ساعة يد ذكية مقاومة للماء',
    'Montre Connectée Étanche',
    'demo-smart-watch',
    'شاشة AMOLED، تتبع النشاط الرياضي والإشعارات باللغة العربية، متوافقة مع Android وiOS.',
    'Écran AMOLED, suivi sportif et notifications en arabe/français.',
    'DEMO-WTC-02', 7500, 6200, 3800, TRUE, TRUE
  )
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_prod_2 FROM public.products WHERE store_id = v_store_id AND slug = 'demo-smart-watch' LIMIT 1;

  INSERT INTO public.products (
    merchant_id, store_id, category_id, name_ar, name_fr, slug,
    description_ar, description_fr, sku, regular_price_dzd, promo_price_dzd, cost_price_dzd,
    is_available, is_featured
  )
  VALUES (
    v_merchant_id, v_store_id, v_cat_home,
    'آلة تحضير القهوة المحمولة',
    'Cafetière Portable Espresso',
    'demo-portable-espresso',
    'مثالية للعمل والسفر — تحضّر قهوة إسبريسو ساخنة في دقائق عبر شاحن USB-C.',
    'Idéale au bureau et en voyage — espresso rapide via USB-C.',
    'DEMO-COF-03', 6800, NULL, 4100, TRUE, FALSE
  )
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_prod_3 FROM public.products WHERE store_id = v_store_id AND slug = 'demo-portable-espresso' LIMIT 1;

  -- 4. Delivery zones for key wilayas (01..58)
  FOREACH v_w IN ARRAY ARRAY[
    '01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16','17','18','19','20',
    '21','22','23','24','25','26','27','28','29','30','31','32','33','34','35','36','37','38','39','40',
    '41','42','43','44','45','46','47','48','49','50','51','52','53','54','55','56','57','58'
  ]
  LOOP
    INSERT INTO public.delivery_zones (
      merchant_id, store_id, wilaya_code, home_delivery_price_dzd, office_pickup_price_dzd, free_delivery_min_order_dzd, is_active
    )
    VALUES (
      v_merchant_id,
      v_store_id,
      v_w,
      CASE WHEN v_w = '16' THEN 400 ELSE 650 END,
      CASE WHEN v_w = '16' THEN 250 ELSE 400 END,
      10000,
      TRUE
    )
    ON CONFLICT DO NOTHING;
  END LOOP;

  -- 5. Demo Warehouse & Stock
  INSERT INTO public.warehouses (merchant_id, name, code, wilaya_code)
  VALUES (v_merchant_id, 'المستودع الرئيسي — الجزائر', 'WH-ALG-01', '16')
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_wh_id FROM public.warehouses WHERE merchant_id = v_merchant_id AND code = 'WH-ALG-01' LIMIT 1;

  IF v_wh_id IS NOT NULL AND v_prod_1 IS NOT NULL THEN
    INSERT INTO public.inventory (merchant_id, warehouse_id, product_id, quantity_on_hand, low_stock_threshold)
    VALUES (v_merchant_id, v_wh_id, v_prod_1, 35, 5)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_wh_id IS NOT NULL AND v_prod_2 IS NOT NULL THEN
    INSERT INTO public.inventory (merchant_id, warehouse_id, product_id, quantity_on_hand, low_stock_threshold)
    VALUES (v_merchant_id, v_wh_id, v_prod_2, 20, 5)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_wh_id IS NOT NULL AND v_prod_3 IS NOT NULL THEN
    INSERT INTO public.inventory (merchant_id, warehouse_id, product_id, quantity_on_hand, low_stock_threshold)
    VALUES (v_merchant_id, v_wh_id, v_prod_3, 4, 5)
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
