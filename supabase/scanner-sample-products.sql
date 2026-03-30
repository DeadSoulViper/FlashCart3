insert into public.products (id, name, description, category, barcode, price, stock, image_url, metadata, is_active)
values
  (
    'd9f4d6d2-31ac-4427-a8ec-822fb7ecf101',
    'Scanner Sample 9980434',
    'Built-in barcode sample imported from the WhatsApp scanner image set.',
    'Groceries',
    '9980434',
    149,
    20,
    '',
    '{"compare_price":169,"store_name":"FlashCart Demo Store","zone":"Trial Zone","aisle":"A1","shelf":"S1","builtin_sample":true,"sample_source":"whatsapp-scanner-set"}'::jsonb,
    true
  ),
  (
    'd9f4d6d2-31ac-4427-a8ec-822fb7ecf102',
    'Scanner Sample 27975337',
    'Built-in barcode sample imported from the WhatsApp scanner image set.',
    'Snacks',
    '27975337',
    199,
    24,
    '',
    '{"compare_price":225,"store_name":"FlashCart Demo Store","zone":"Trial Zone","aisle":"A2","shelf":"S3","builtin_sample":true,"sample_source":"whatsapp-scanner-set"}'::jsonb,
    true
  ),
  (
    'd9f4d6d2-31ac-4427-a8ec-822fb7ecf103',
    'Scanner Sample 12345678',
    'Built-in barcode sample imported from the WhatsApp scanner image set.',
    'Household',
    '12345678',
    229,
    18,
    '',
    '{"compare_price":259,"store_name":"FlashCart Demo Store","zone":"Home Care","aisle":"B1","shelf":"S2","builtin_sample":true,"sample_source":"whatsapp-scanner-set"}'::jsonb,
    true
  ),
  (
    'd9f4d6d2-31ac-4427-a8ec-822fb7ecf104',
    'Scanner Sample 8901396603092',
    'Built-in barcode sample imported from the WhatsApp scanner image set.',
    'Beverages',
    '8901396603092',
    249,
    16,
    '',
    '{"compare_price":279,"store_name":"FlashCart Demo Store","zone":"Drinks","aisle":"C2","shelf":"S1","builtin_sample":true,"sample_source":"whatsapp-scanner-set"}'::jsonb,
    true
  ),
  (
    'd9f4d6d2-31ac-4427-a8ec-822fb7ecf105',
    'Scanner Sample 349755337',
    'Built-in barcode sample imported from the WhatsApp scanner image set.',
    'Personal Care',
    '349755337',
    179,
    22,
    '',
    '{"compare_price":210,"store_name":"FlashCart Demo Store","zone":"Wellness","aisle":"D1","shelf":"S4","builtin_sample":true,"sample_source":"whatsapp-scanner-set"}'::jsonb,
    true
  ),
  (
    'd9f4d6d2-31ac-4427-a8ec-822fb7ecf106',
    'Scanner Sample 95200002',
    'Built-in barcode sample imported from the WhatsApp scanner image set.',
    'Electronics',
    '95200002',
    329,
    12,
    '',
    '{"compare_price":359,"store_name":"FlashCart Demo Store","zone":"Gadgets","aisle":"E3","shelf":"S2","builtin_sample":true,"sample_source":"whatsapp-scanner-set"}'::jsonb,
    true
  )
on conflict (id) do update
set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  barcode = excluded.barcode,
  price = excluded.price,
  stock = excluded.stock,
  image_url = excluded.image_url,
  metadata = excluded.metadata,
  is_active = excluded.is_active;
