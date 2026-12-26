-- Catalogue fictif : matériel de sécurité numérique du quotidien. Prix en dirhams (MAD).
INSERT INTO products (name, description, category, price, stock, image_url, created_at) VALUES
('Clé de sécurité FIDO2 USB-C', 'Clé physique pour la double authentification. Se branche en USB-C et se valide d''un simple contact.', 'AUTHENTIFICATION', 349.00, 40, '/images/cle-usb-c.svg', now() - interval '12 days'),
('Clé de sécurité NFC', 'Même usage que la version USB-C, avec lecture sans contact pour les téléphones compatibles.', 'AUTHENTIFICATION', 429.00, 25, '/images/cle-nfc.svg', now() - interval '11 days'),
('Lecteur d''empreinte USB', 'Lecteur compact pour ouvrir une session Windows sans saisir de mot de passe.', 'AUTHENTIFICATION', 279.00, 18, '/images/lecteur-empreinte.svg', now() - interval '10 days'),
('Cache webcam coulissant (lot de 3)', 'Trois caches fins à coller devant la caméra. L''ordinateur se ferme normalement.', 'CONFIDENTIALITE', 59.00, 120, '/images/cache-webcam.svg', now() - interval '9 days'),
('Filtre de confidentialité 14 pouces', 'Film amovible qui assombrit l''écran pour les personnes placées sur les côtés.', 'CONFIDENTIALITE', 389.00, 15, '/images/filtre-ecran.svg', now() - interval '8 days'),
('Pochette anti-ondes pour téléphone', 'Pochette blindée qui coupe les communications sans fil de l''appareil rangé à l''intérieur.', 'CONFIDENTIALITE', 189.00, 30, '/images/pochette.svg', now() - interval '7 days'),
('Bloqueur de données USB', 'Adaptateur qui laisse passer le courant mais pas les données, utile sur les bornes de recharge publiques.', 'CONFIDENTIALITE', 79.00, 80, '/images/bloqueur-usb.svg', now() - interval '6 days'),
('Disque SSD chiffré 1 To', 'Disque externe à chiffrement matériel, déverrouillé par un code saisi sur son clavier.', 'STOCKAGE', 1890.00, 8, '/images/ssd-chiffre.svg', now() - interval '5 days'),
('Clé USB chiffrée 64 Go', 'Clé de stockage protégée par mot de passe avec chiffrement automatique des fichiers.', 'STOCKAGE', 549.00, 22, '/images/cle-chiffree.svg', now() - interval '4 days'),
('Câble antivol pour portable', 'Câble en acier de 1,8 m avec serrure à combinaison pour fixer un ordinateur à un bureau.', 'PROTECTION', 229.00, 35, '/images/cable-antivol.svg', now() - interval '3 days'),
('Coffre ignifuge pour documents', 'Petit coffre à clé pour les papiers, les clés de secours et les supports de sauvegarde.', 'PROTECTION', 990.00, 6, '/images/coffre.svg', now() - interval '2 days'),
('Destructeur de documents', 'Coupe croisée, jusqu''à huit feuilles à la fois, avec bac de quinze litres.', 'PROTECTION', 1150.00, 0, '/images/destructeur.svg', now() - interval '1 day');
