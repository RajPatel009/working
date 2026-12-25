-- Optional fictional SAMPLE seed data for Ponda, Goa.
-- Easily delete all sample rows later with:
--   DELETE FROM public.places WHERE is_sample = true;

insert into public.places (id, name, place_type, area, address, lat, lng, hours, gst_rate, alcohol_tax_rate, prices_include_tax, fssai_rating, is_veg_only, is_published, is_sample)
values
  ('11111111-1111-4111-8111-111111111101', 'SAMPLE Konkan Spice Kitchen', 'restaurant', 'Tisk, Ponda', 'Near Tisk Market, Ponda, Goa 403401', 15.4076, 74.0102, '[{"open":"11:30","close":"15:30"},{"open":"18:30","close":"23:00"}]'::jsonb, 5, 22, false, '4 / 5', false, true, true),
  ('11111111-1111-4111-8111-111111111102', 'SAMPLE Farmagudi Chai & Toast', 'cafe', 'Farmagudi, Ponda', 'Opp. Engineering College Road, Farmagudi, Goa', 15.4153, 73.9891, '[{"open":"08:00","close":"21:30"}]'::jsonb, 5, 22, true, null, false, true, true),
  ('11111111-1111-4111-8111-111111111103', 'SAMPLE Old Market Veg Bhojanalay', 'restaurant', 'Ponda Market', 'Behind Municipal Market, Ponda, Goa', 15.4021, 74.0148, '[{"open":"07:30","close":"15:00"},{"open":"17:30","close":"22:00"}]'::jsonb, 5, 22, true, '4.5 / 5', true, true, true)
on conflict (id) do nothing;

insert into public.menu_sections (id, place_id, name, sort_order)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Thalis & Mains', 1),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'Sandwiches & Bowls', 1),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111103', 'Meals & Tiffin', 1)
on conflict (id) do nothing;

insert into public.menu_items (id, place_id, section_id, name, dish_role, is_veg, is_alcohol, serves, current_price, check_count, is_sample)
values
  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Veg Goan Thali', 'main', true, false, 1, 140, 5, true),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Kingfish Curry Rice Thali', 'main', false, false, 1, 240, 4, true),
  ('33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222202', 'Masala Cheese Toastie', 'main', true, false, 1, 95, 7, true),
  ('33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222203', 'Mini Veg Thali', 'main', true, false, 1, 110, 8, true)
on conflict (id) do nothing;
