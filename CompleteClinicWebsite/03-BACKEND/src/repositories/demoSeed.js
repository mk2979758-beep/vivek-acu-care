/**
 * Safe demo/seed content based on the clinic's supplied homepage reference.
 * Do not add invented testimonials, doctors, branch addresses or medicine
 * instructions here. Real clinic updates must go through the admin panel.
 */
const NOW = '2026-12-16T00:00:00.000Z';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function weekTimings(branchId, { closedDay = null, callToConfirm = false } = {}) {
  return DAYS.map((_, day) => ({
    id: `timing-${branchId}-${day}`,
    branch_id: branchId,
    day_of_week: day,
    is_closed: !callToConfirm && day === closedDay,
    opens_at: callToConfirm ? null : '10:00',
    closes_at: callToConfirm ? null : '17:00',
    notes: callToConfirm ? 'Call to confirm timing' : '',
  }));
}

export function createDemoSeed() {
  const salempurId = '11111111-1111-4111-8111-111111111111';
  const bhatparId = '22222222-2222-4222-8222-222222222222';
  const salempurMap = 'https://maps.app.goo.gl/aiUhRcB9L9f8bfPR9';
  const bhatparMap = 'https://maps.app.goo.gl/82u2d1hq3Yctz2WG6';

  return {
    site_settings: [
      {
        id: 1,
        clinic_name: 'Vivek Acupressure & Natural Health Care',
        clinic_name_hi: 'विवेक एक्यूप्रेशर नेचुरल हेल्थ केयर',
        location_line: 'Salempur & Bhatpar Rani, Deoria',
        logo_url: '',
        updated_at: NOW,
      },
    ],
    hero_content: [
      {
        id: 1,
        headline: 'Holistic healing, the natural way.',
        description:
          'विवेक एक्यूप्रेशर और आयुर्वेदिक थेरेपी के साथ पुरानी और रोज़मर्रा की स्वास्थ्य समस्याओं में देखभाल — सलेमपुर और भटपर रानी की हमारी क्लिनिकों में।',
        image_url: '',
        primary_cta_label: 'Call to book',
        primary_cta_url: 'tel:+916386491513',
        secondary_cta_label: 'Our clinics',
        secondary_cta_url: '/clinics',
        stats: [
          { value: '8+', label: 'वर्षों का अनुभव' },
          { value: '5000+', label: 'मरीज़ों का इलाज' },
        ],
        focus_title: 'इन बीमारियों के विशेषज्ञ',
        focus_description:
          'हमारे यहाँ इन सभी बीमारियों का इलाज सिर्फ़ लक्षणों को दबाकर नहीं, बल्कि जड़ से किया जाता है, ताकि राहत स्थायी रहे। अपनी समस्या पर परामर्श के लिए क्लिनिक पर कॉल करें।',
        focus_areas: [
          'किडनी स्टोन',
          'लिवर फैटी',
          'बीपी (उच्च रक्तचाप)',
          'शुगर (मधुमेह)',
          'गठिया',
          'अस्थमा',
          'सर्वाइकल',
          'माइग्रेन',
          'पर्सनल प्रॉब्लम',
          'स्किन एलर्जी',
          'मोटापा',
          'बुखार',
          'खाँसी',
          'डिप्रेशन',
          'स्मृति रोग',
          'गैस',
          'कब्ज़',
          'यूटरस सिस्ट',
        ],
        updated_at: NOW,
      },
    ],
    clinic_information: [
      {
        id: 1,
        heading: 'About our clinic',
        introduction:
          'विवेक एक्यूप्रेशर नेचुरल हेल्थ केयर में पारंपरिक एक्यूप्रेशर, आयुर्वेदिक थेरेपी और प्राकृतिक उपचार एक साथ मिलते हैं। हमारे यहाँ हर बीमारी का इलाज जड़ से किया जाता है।',
        therapy_heading: 'Root-cause approach',
        therapy_description:
          'हम सिर्फ़ लक्षण नहीं, पूरे शरीर को समझकर उपचार की योजना बनाते हैं। हाथों से एक्यूप्रेशर और आयुर्वेदिक व प्राकृतिक तरीकों से उपचार किया जाता है।',
        therapy_image_url: '',
        clinic_details:
          'हमारे विशेषज्ञों को 8 वर्षों से अधिक का अनुभव है और वे हज़ारों मरीज़ों की सेवा कर चुके हैं। हमारी क्लिनिक सलेमपुर और भटपर रानी, देवरिया में हैं।',
        image_url: '',
        image_caption: '',
        updated_at: NOW,
      },
    ],
    contact_details: [
      {
        id: 1,
        phones: [
          { label: 'Dr. Ashok Kushwaha', number: '+916386491513' },
          { label: 'Dr. Umarawati Devi', number: '+917379855344' },
        ],
        address: 'Near Kotwali, Salempur, Deoria, Uttar Pradesh 274001',
        maps_url: salempurMap,
        email: '',
        updated_at: NOW,
      },
    ],
    footer_content: [
      {
        id: 1,
        description:
          'विवेक एक्यूप्रेशर नेचुरल हेल्थ केयर — सलेमपुर और भटपर रानी, देवरिया में पारंपरिक एक्यूप्रेशर, आयुर्वेदिक थेरेपी और प्राकृतिक स्वास्थ्य देखभाल।',
        links: [
          { label: 'Home', href: '/' },
          { label: 'Specialists', href: '/specialists' },
          { label: 'About Our Clinic', href: '/about' },
          { label: 'Clinics & Timings', href: '/clinics' },
          { label: 'Special Medicine', href: '/medicines' },
          { label: 'Happy Patients', href: '/happy-patients' },
          { label: 'Notifications', href: '/notifications' },
          { label: 'Contact', href: '/contact' },
        ],
        copyright_text: '© 2026 विवेक एक्यूप्रेशर नेचुरल हेल्थ केयर, सलेमपुर',
        updated_at: NOW,
      },
    ],
    specialists: [
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        name: 'Dr. Ashok Kushwaha',
        qualification: '',
        specialization: 'Senior Acupressure Practitioner',
        experience: '8+ years',
        description: 'Senior acupressure practitioner at Vivek Acupressure & Natural Health Care.',
        photo_url: '',
        status: 'published',
        sort_order: 1,
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        name: 'Dr. Umarawati Devi',
        qualification: '',
        specialization: 'Holistic Health Expert',
        experience: '8+ years',
        description: 'Holistic health expert at Vivek Acupressure & Natural Health Care.',
        photo_url: '',
        status: 'published',
        sort_order: 2,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    clinic_branches: [
      {
        id: salempurId,
        name: 'Salempur Clinic',
        address: 'Near Kotwali, Salempur, Deoria, Uttar Pradesh 274001',
        phone: '+916386491513',
        maps_url: salempurMap,
        description: '',
        image_url: '',
        hours_note: '',
        temporarily_closed: false,
        temporary_closure_note: '',
        closure_until: null,
        status: 'published',
        sort_order: 1,
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: bhatparId,
        name: 'Bhatpar Rani Clinic',
        address: 'Near Global Computer Institute, Belpar Dhala, Bhatpar Rani, Deoria, Uttar Pradesh',
        phone: '+916386491513',
        maps_url: bhatparMap,
        description: '',
        image_url: '',
        hours_note: 'Timings here change, so please phone first. We will confirm the day and the practitioner available.',
        temporarily_closed: false,
        temporary_closure_note: '',
        closure_until: null,
        status: 'published',
        sort_order: 2,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    clinic_timings: [
      ...weekTimings(salempurId, { closedDay: 4 }),
      ...weekTimings(bhatparId, { callToConfirm: true }),
    ],
    special_medicines: [
      {
        id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        name: 'जोड़ों का तेल',
        image_url: '',
        description: 'जोड़ों के दर्द, गठिया और सूजन में उपयोग के लिए।',
        intended_use: 'जोड़ों के दर्द, गठिया और सूजन में',
        patient_information: 'बड़े-बुज़ुर्ग और जोड़ों के दर्द से परेशान लोग',
        how_to_take: 'हल्की मालिश करके, 2-3 बूँद',
        when_to_take: 'दिन में 2 बार',
        precautions: 'खुली चोट पर न लगाएँ, आँखों से दूर रखें',
        status: 'published',
        sort_order: 1,
        created_at: NOW,
        updated_at: NOW,
      },
      {
        id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        name: 'कफ सिरप',
        image_url: '',
        description: 'खाँसी, जुकाम और गले की खराश में उपयोग के लिए।',
        intended_use: 'खाँसी, जुकाम और गले की खराश में',
        patient_information: 'बच्चे (6 साल से ऊपर) और बड़े',
        how_to_take: 'बच्चे: 1 चम्मच, बड़े: 2 चम्मच',
        when_to_take: 'सुबह-शाम, खाने के बाद',
        precautions: 'गर्भवती महिलाएँ डॉक्टर से पूछकर लें',
        status: 'published',
        sort_order: 2,
        created_at: NOW,
        updated_at: NOW,
      },
    ],
    happy_patients: [],
    notifications: [],
    media_library: [],
    admin_profile: {
      id: '00000000-0000-4000-8000-000000000001',
      full_name: 'Clinic Administrator',
      role: 'admin',
      is_active: true,
      created_at: NOW,
      updated_at: NOW,
    },
  };
}
