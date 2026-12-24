-- ============================================================================
-- WASL Commerce — Atomic Merchant Provisioning Trigger on auth.users
-- Provisions public.users, organizations, merchants, merchant_members, and
-- activity_logs inside the same transaction as Supabase Auth signUp(),
-- eliminating the need for SUPABASE_SERVICE_ROLE_KEY in the registration route.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_merchant_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_business_name TEXT;
  v_phone TEXT;
  v_locale TEXT;
  v_base_slug TEXT;
  v_slug TEXT;
  v_org_id UUID;
  v_merchant_id UUID;
BEGIN
  v_full_name := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  v_business_name := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'business_name', '')), '');
  v_phone := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'phone', '')), '');
  v_locale := COALESCE(NEW.raw_user_meta_data->>'locale', 'ar');

  IF v_locale NOT IN ('ar', 'fr', 'en') THEN
    v_locale := 'ar';
  END IF;

  INSERT INTO public.users (
    id,
    email,
    full_name,
    phone,
    preferred_locale,
    platform_role
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(v_full_name, split_part(NEW.email, '@', 1)),
    v_phone,
    v_locale,
    'user'
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_business_name IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.merchant_members WHERE user_id = NEW.id
  ) THEN
    v_base_slug := LEFT(
      TRIM(BOTH '-' FROM regexp_replace(lower(v_business_name), '[^a-z0-9]+', '-', 'g')),
      40
    );

    IF v_base_slug = '' THEN
      v_base_slug := 'merchant';
    END IF;

    v_slug := v_base_slug || '-' || substr(md5(gen_random_uuid()::text), 1, 5);

    INSERT INTO public.organizations (legal_name, country_code)
    VALUES (v_business_name, 'DZ')
    RETURNING id INTO v_org_id;

    INSERT INTO public.merchants (
      organization_id,
      business_name,
      slug,
      contact_email,
      contact_phone,
      status
    )
    VALUES (
      v_org_id,
      v_business_name,
      v_slug,
      NEW.email,
      v_phone,
      'active'
    )
    RETURNING id INTO v_merchant_id;

    INSERT INTO public.merchant_members (
      merchant_id,
      user_id,
      role,
      is_active
    )
    VALUES (
      v_merchant_id,
      NEW.id,
      'business_owner',
      TRUE
    );

    INSERT INTO public.activity_logs (
      merchant_id,
      actor_user_id,
      action,
      resource_type,
      resource_id,
      metadata
    )
    VALUES (
      v_merchant_id,
      NEW.id,
      'merchant.registered',
      'merchant',
      v_merchant_id,
      jsonb_build_object('locale', v_locale)
    );
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_merchant_registration() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_provision_merchant ON auth.users;

CREATE TRIGGER on_auth_user_created_provision_merchant
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_merchant_registration();
