-- Photos définitives du catalogue : elles remplacent les dessins provisoires de la version V2.
UPDATE products SET image_url = replace(image_url, '.svg', '.webp')
WHERE image_url IN ('/images/cle-usb-c.svg', '/images/cle-nfc.svg', '/images/lecteur-empreinte.svg', '/images/cache-webcam.svg',
                    '/images/filtre-ecran.svg', '/images/pochette.svg', '/images/bloqueur-usb.svg', '/images/ssd-chiffre.svg',
                    '/images/cle-chiffree.svg', '/images/cable-antivol.svg', '/images/coffre.svg', '/images/destructeur.svg');
