-- ============================================================================
-- Migration 004: initial website content supplied by the clinic
-- Safe to run more than once. It does not overwrite edits made later, and it
-- does not create fake testimonials, notifications or administrator accounts.
-- ============================================================================

insert into public.site_settings (id, clinic_name, clinic_name_hi, location_line, logo_url)
values (
  1,
  'Vivek Acupressure & Natural Health Care',
  'विवेक एक्यूप्रेशर नेचुरल हेल्थ केयर',
  'Salempur & Bhatpar Rani, Deoria',
  ''
)
on conflict (id) do nothing;

insert into public.hero_content (
  id, headline, description, image_url,
  primary_cta_label, primary_cta_url, secondary_cta_label, secondary_cta_url,
  stats, focus_title, focus_description, focus_areas
)
values (
  1,
  'Holistic healing, the natural way.',
  'विवेक एक्यूप्रेशर और आयुर्वेदिक थेरेपी के साथ पुरानी और रोज़मर्रा की स्वास्थ्य समस्याओं में देखभाल — सलेमपुर और भटपर रानी की हमारी क्लिनिकों में।',
  '',
  'Call to book',
  'tel:+916386491513',
  'Our clinics',
  '/clinics',
  '[{"value":"8+","label":"वर्षों का अनुभव"},{"value":"5000+","label":"मरीज़ों का इलाज"}]'::jsonb,
  'इन बीमारियों के विशेषज्ञ',
  'हमारे यहाँ इन सभी बीमारियों का इलाज सिर्फ़ लक्षणों को दबाकर नहीं, बल्कि जड़ से किया जाता है, ताकि राहत स्थायी रहे। अपनी समस्या पर परामर्श के लिए क्लिनिक पर कॉल करें।',
  '["किडनी स्टोन","लिवर फैटी","बीपी (उच्च रक्तचाप)","शुगर (मधुमेह)","गठिया","अस्थमा","सर्वाइकल","माइग्रेन","पर्सनल प्रॉब्लम","स्किन एलर्जी","मोटापा","बुखार","खाँसी","डिप्रेशन","स्मृति रोग","गैस","कब्ज़","यूटरस सिस्ट"]'::jsonb
)
on conflict (id) do nothing;

insert into public.clinic_information (
  id, heading, introduction, therapy_heading, therapy_description,
  therapy_image_url, clinic_details, image_url, image_caption
)
values (
  1,
  'About our clinic',
  'विवेक एक्यूप्रेशर नेचुरल हेल्थ केयर में पारंपरिक एक्यूप्रेशर, आयुर्वेदिक थेरेपी और प्राकृतिक उपचार एक साथ मिलते हैं। हमारे यहाँ हर बीमारी का इलाज जड़ से किया जाता है।',
  'Root-cause approach',
  'हम सिर्फ़ लक्षण नहीं, पूरे शरीर को समझकर उपचार की योजना बनाते हैं। हाथों से एक्यूप्रेशर और आयुर्वेदिक व प्राकृतिक तरीकों से उपचार किया जाता है।',
  '',
  'हमारे विशेषज्ञों को 8 वर्षों से अधिक का अनुभव है और वे हज़ारों मरीज़ों की सेवा कर चुके हैं। हमारी क्लिनिक सलेमपुर और भटपर रानी, देवरिया में हैं।',
  '',
  ''
)
on conflict (id) do nothing;

insert into public.contact_details (id, phones, address, maps_url, email)
values (
  1,
  '[{"label":"Dr. Ashok Kushwaha","number":"+916386491513"},{"label":"Dr. Umarawati Devi","number":"+917379855344"}]'::jsonb,
  'Near Kotwali, Salempur, Deoria, Uttar Pradesh 274001',
  'https://maps.app.goo.gl/aiUhRcB9L9f8bfPR9',
  ''
)
on conflict (id) do nothing;

insert into public.footer_content (id, description, links, copyright_text)
values (
  1,
  'विवेक एक्यूप्रेशर नेचुरल हेल्थ केयर — सलेमपुर और भटपर रानी, देवरिया में पारंपरिक एक्यूप्रेशर, आयुर्वेदिक थेरेपी और प्राकृतिक स्वास्थ्य देखभाल।',
  '[{"label":"Home","href":"/"},{"label":"Specialists","href":"/specialists"},{"label":"About Our Clinic","href":"/about"},{"label":"Clinics & Timings","href":"/clinics"},{"label":"Special Medicine","href":"/medicines"},{"label":"Happy Patients","href":"/happy-patients"},{"label":"Notifications","href":"/notifications"},{"label":"Contact","href":"/contact"}]'::jsonb,
  '© 2026 विवेक एक्यूप्रेशर नेचुरल हेल्थ केयर, सलेमपुर'
)
on conflict (id) do nothing;

-- Specialists supplied in the homepage reference.
insert into public.specialists (id, name, qualification, specialization, experience, description, photo_url, status, sort_order)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Dr. Ashok Kushwaha',
    '',
    'Senior Acupressure Practitioner',
    '8+ years',
    'Senior acupressure practitioner at Vivek Acupressure & Natural Health Care.',
    '',
    'published',
    1
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Dr. Umarawati Devi',
    '',
    'Holistic Health Expert',
    '8+ years',
    'Holistic health expert at Vivek Acupressure & Natural Health Care.',
    '',
    'published',
    2
  )
on conflict (id) do nothing;

-- Clinic branches supplied in the homepage reference.
insert into public.clinic_branches (
  id, name, address, phone, maps_url, description, image_url, hours_note,
  temporarily_closed, temporary_closure_note, closure_until, status, sort_order
)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'Salempur Clinic',
    'Near Kotwali, Salempur, Deoria, Uttar Pradesh 274001',
    '+916386491513',
    'https://maps.app.goo.gl/aiUhRcB9L9f8bfPR9',
    '',
    '',
    '',
    false,
    '',
    null,
    'published',
    1
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Bhatpar Rani Clinic',
    'Near Global Computer Institute, Belpar Dhala, Bhatpar Rani, Deoria, Uttar Pradesh',
    '+916386491513',
    'https://maps.app.goo.gl/82u2d1hq3Yctz2WG6',
    '',
    '',
    'Timings here change, so please phone first. We will confirm the day and the practitioner available.',
    false,
    '',
    null,
    'published',
    2
  )
on conflict (id) do nothing;

-- Salempur: open 10:00-17:00, closed only on Thursday (day 4).
-- Bhatpar Rani: hours vary, so every day shows "Call to confirm timing".
insert into public.clinic_timings (branch_id, day_of_week, is_closed, opens_at, closes_at, notes)
values
  ('11111111-1111-4111-8111-111111111111', 0, false, '10:00', '17:00', ''),
  ('11111111-1111-4111-8111-111111111111', 1, false, '10:00', '17:00', ''),
  ('11111111-1111-4111-8111-111111111111', 2, false, '10:00', '17:00', ''),
  ('11111111-1111-4111-8111-111111111111', 3, false, '10:00', '17:00', ''),
  ('11111111-1111-4111-8111-111111111111', 4, true, null, null, ''),
  ('11111111-1111-4111-8111-111111111111', 5, false, '10:00', '17:00', ''),
  ('11111111-1111-4111-8111-111111111111', 6, false, '10:00', '17:00', ''),
  ('22222222-2222-4222-8222-222222222222', 0, false, null, null, 'Call to confirm timing'),
  ('22222222-2222-4222-8222-222222222222', 1, false, null, null, 'Call to confirm timing'),
  ('22222222-2222-4222-8222-222222222222', 2, false, null, null, 'Call to confirm timing'),
  ('22222222-2222-4222-8222-222222222222', 3, false, null, null, 'Call to confirm timing'),
  ('22222222-2222-4222-8222-222222222222', 4, false, null, null, 'Call to confirm timing'),
  ('22222222-2222-4222-8222-222222222222', 5, false, null, null, 'Call to confirm timing'),
  ('22222222-2222-4222-8222-222222222222', 6, false, null, null, 'Call to confirm timing')
on conflict (branch_id, day_of_week) do nothing;

-- Medicine information supplied by the clinic in the homepage reference.
-- Only clinic-approved medical instructions should be published here.
insert into public.special_medicines (
  id, name, image_url, description, intended_use, patient_information,
  how_to_take, when_to_take, precautions, status, sort_order
)
values
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'जोड़ों का तेल',
    '',
    'जोड़ों के दर्द, गठिया और सूजन में उपयोग के लिए।',
    'जोड़ों के दर्द, गठिया और सूजन में',
    'बड़े-बुज़ुर्ग और जोड़ों के दर्द से परेशान लोग',
    'हल्की मालिश करके, 2-3 बूँद',
    'दिन में 2 बार',
    'खुली चोट पर न लगाएँ, आँखों से दूर रखें',
    'published',
    1
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'कफ सिरप',
    '',
    'खाँसी, जुकाम और गले की खराश में उपयोग के लिए।',
    'खाँसी, जुकाम और गले की खराश में',
    'बच्चे (6 साल से ऊपर) और बड़े',
    'बच्चे: 1 चम्मच, बड़े: 2 चम्मच',
    'सुबह-शाम, खाने के बाद',
    'गर्भवती महिलाएँ डॉक्टर से पूछकर लें',
    'published',
    2
  )
on conflict (id) do nothing;
