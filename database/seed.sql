-- ============================================================
-- MediCart – Seed Data
-- Run this AFTER schema.sql in Supabase SQL Editor
-- 30 realistic medicines across 8 categories
-- ============================================================

INSERT INTO public.medicines (name, description, category, brand, image_url, price, stock, prescription_required)
VALUES

-- ============================================================
-- PAIN RELIEF (5 products)
-- ============================================================
(
  'Crocin Pain Relief',
  'Paracetamol 500mg tablets for fast relief from headache, body pain, toothache and mild fever. Each strip contains 10 tablets.',
  'Pain Relief',
  'GSK',
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  45.00, 150, FALSE
),
(
  'Combiflam Tablets',
  'Ibuprofen + Paracetamol combination for effective relief from pain and inflammation. Ideal for joint pain, muscle aches and headaches.',
  'Pain Relief',
  'Sanofi',
  'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400&q=80',
  65.00, 120, FALSE
),
(
  'Volini Pain Relief Gel',
  'Diclofenac diethylamine gel for topical application. Provides fast relief from sprains, strains, backache and sports injuries. 30g tube.',
  'Pain Relief',
  'Pfizer',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&q=80',
  185.00, 80, FALSE
),
(
  'Aspirin 75mg',
  'Low-dose aspirin for pain relief and cardiovascular protection. Used as a blood thinner under medical supervision.',
  'Pain Relief',
  'Bayer',
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  35.00, 200, TRUE
),
(
  'Moov Advanced Cream',
  'Fast-acting pain relief cream with wintergreen oil, turpentine oil and eucalyptus oil for muscle and joint pain. 50g tube.',
  'Pain Relief',
  'Reckitt',
  'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400&q=80',
  120.00, 95, FALSE
),

-- ============================================================
-- FEVER AND COLD (4 products)
-- ============================================================
(
  'Calpol 500mg',
  'Paracetamol 500mg for fever and cold. Gentle on stomach, suitable for adults. Provides relief within 30 minutes.',
  'Fever and Cold',
  'GSK',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&q=80',
  52.00, 180, FALSE
),
(
  'Sinarest Tablet',
  'Combination of Paracetamol, Phenylephrine and Chlorpheniramine for cold, sinusitis, runny nose and nasal congestion.',
  'Fever and Cold',
  'Centaur Pharma',
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  48.00, 140, FALSE
),
(
  'Vicks Action 500',
  'Multi-symptom cold and flu relief with Paracetamol, Caffeine and Phenylephrine. For fever, headache, blocked nose.',
  'Fever and Cold',
  'P&G Health',
  'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400&q=80',
  58.00, 110, FALSE
),
(
  'D-Cold Total',
  'Complete cold relief formula with Paracetamol + Decongestant + Antihistamine. Relieves running nose, sneezing and body ache.',
  'Fever and Cold',
  'Wockhardt',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&q=80',
  72.00, 100, FALSE
),

-- ============================================================
-- VITAMINS AND SUPPLEMENTS (5 products)
-- ============================================================
(
  'Revital H Capsules',
  'Complete daily health supplement with 29 vital nutrients including vitamins, minerals, ginseng and antioxidants. Pack of 30 capsules.',
  'Vitamins and Supplements',
  'Ranbaxy',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80',
  420.00, 60, FALSE
),
(
  'Vitamin C 500mg Tablets',
  'Effervescent Vitamin C tablets for immunity boost, skin health and antioxidant protection. Pack of 20 tablets.',
  'Vitamins and Supplements',
  'Himalaya',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80',
  180.00, 90, FALSE
),
(
  'Shelcal 500 Tablets',
  'Calcium + Vitamin D3 supplement for strong bones, teeth and muscle function. Each tablet provides 500mg elemental calcium.',
  'Vitamins and Supplements',
  'Torrent Pharma',
  'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400&q=80',
  215.00, 75, FALSE
),
(
  'Supradyn Daily',
  'Multivitamin and multimineral supplement with 23 essential nutrients for daily energy, immunity and overall wellness.',
  'Vitamins and Supplements',
  'Bayer',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80',
  380.00, 55, FALSE
),
(
  'Omega-3 Fish Oil 1000mg',
  'High-purity Omega-3 fish oil capsules for heart health, brain function and joint flexibility. Pack of 60 softgels.',
  'Vitamins and Supplements',
  'HealthKart',
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  499.00, 45, FALSE
),

-- ============================================================
-- ALLERGY RELIEF (3 products)
-- ============================================================
(
  'Cetrizine 10mg',
  'Cetirizine hydrochloride antihistamine for allergic rhinitis, urticaria, hay fever and skin allergies. Non-drowsy formula.',
  'Allergy Relief',
  'Cipla',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&q=80',
  38.00, 160, FALSE
),
(
  'Allegra 120mg',
  'Fexofenadine 120mg for fast 24-hour allergy relief. Non-sedating antihistamine for seasonal and perennial allergic rhinitis.',
  'Allergy Relief',
  'Sanofi',
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  185.00, 85, FALSE
),
(
  'Avil 25mg Tablets',
  'Pheniramine maleate antihistamine for allergic conditions, itching, urticaria and drug allergies.',
  'Allergy Relief',
  'Aventis',
  'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400&q=80',
  28.00, 130, FALSE
),

-- ============================================================
-- DIGESTIVE HEALTH (4 products)
-- ============================================================
(
  'Digene Gel',
  'Antacid gel for immediate relief from acidity, heartburn and indigestion. Contains aluminium and magnesium hydroxide. 200ml bottle.',
  'Digestive Health',
  'Abbott',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&q=80',
  142.00, 95, FALSE
),
(
  'Pudin Hara Pearls',
  'Peppermint oil capsules for gas, bloating, indigestion and stomach cramps. 100% natural Ayurvedic formula. Pack of 30 pearls.',
  'Digestive Health',
  'Dabur',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80',
  85.00, 120, FALSE
),
(
  'Pantocid 40mg',
  'Pantoprazole 40mg for gastric ulcers, GERD, acid reflux and erosive esophagitis. Take 30 mins before meals.',
  'Digestive Health',
  'Sun Pharma',
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  128.00, 110, TRUE
),
(
  'Electral Powder',
  'ORS (Oral Rehydration Salts) powder for dehydration due to diarrhea, vomiting, excessive sweating. Lemon flavour. Pack of 10 sachets.',
  'Digestive Health',
  'FDC',
  'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400&q=80',
  65.00, 200, FALSE
),

-- ============================================================
-- FIRST AID (3 products)
-- ============================================================
(
  'Band-Aid Flexible Fabric',
  'Flexible fabric bandages for cuts, scrapes and blisters. Stays on through hand washing. Pack of 30 strips in assorted sizes.',
  'First Aid',
  'Johnson & Johnson',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&q=80',
  155.00, 150, FALSE
),
(
  'Betadine Antiseptic Solution',
  'Povidone-iodine 10% antiseptic solution for wound cleaning, minor cuts and abrasions. Prevents infection. 30ml bottle.',
  'First Aid',
  'Win-Medicare',
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  98.00, 180, FALSE
),
(
  'Dettol Antiseptic Liquid',
  'Trusted antiseptic liquid for skin wounds, cuts, insect bites and hygiene. Clinically tested formula. 250ml bottle.',
  'First Aid',
  'Reckitt',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80',
  185.00, 130, FALSE
),

-- ============================================================
-- PERSONAL CARE (3 products)
-- ============================================================
(
  'Himalaya Neem Face Wash',
  'Purifying neem face wash for pimples, blackheads and oily skin. Clinically tested, paraben-free. 150ml tube.',
  'Personal Care',
  'Himalaya',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80',
  175.00, 90, FALSE
),
(
  'Lacto Calamine Lotion',
  'Skin-balancing lotion with kaolin clay for oily skin, pimple marks and blemishes. Provides matte finish. 120ml bottle.',
  'Personal Care',
  'Piramal',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&q=80',
  220.00, 70, FALSE
),
(
  'Neutrogena Sunscreen SPF 50',
  'Lightweight, non-greasy sunscreen lotion with SPF 50 UVA/UVB protection. Dermatologist tested. Water resistant. 88ml.',
  'Personal Care',
  'Neutrogena',
  'https://images.unsplash.com/photo-1550572017-edd951b55104?w=400&q=80',
  499.00, 55, FALSE
),

-- ============================================================
-- HEALTHCARE PRODUCTS (3 products)
-- ============================================================
(
  'Dr. Morepen Glucometer',
  'Bluetooth-enabled blood glucose monitoring system with 50 test strips. Auto-coding, large display, 500 reading memory.',
  'Healthcare Products',
  'Dr. Morepen',
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&q=80',
  899.00, 35, FALSE
),
(
  'Omron BP Monitor',
  'Digital blood pressure monitor with upper arm cuff. Clinically validated, WHO classification indicator, 60 reading memory.',
  'Healthcare Products',
  'Omron',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=400&q=80',
  1899.00, 20, FALSE
),
(
  'Pulse Oximeter',
  'Fingertip pulse oximeter for SpO2 and pulse rate monitoring. OLED display, auto power-off, FDA approved. Includes lanyard.',
  'Healthcare Products',
  'Accusure',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80',
  599.00, 40, FALSE
);
