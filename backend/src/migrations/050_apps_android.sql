ALTER TABLE aplicativos ADD COLUMN pacote_android TEXT;
CREATE UNIQUE INDEX aplicativos_pacote_android ON aplicativos(pacote_android) WHERE pacote_android IS NOT NULL;

UPDATE aplicativos SET pacote_android = 'com.instagram.android' WHERE id = 'instagram';
UPDATE aplicativos SET pacote_android = 'com.zhiliaoapp.musically' WHERE id = 'tiktok';
UPDATE aplicativos SET pacote_android = 'com.google.android.youtube' WHERE id = 'youtube';
UPDATE aplicativos SET pacote_android = 'com.twitter.android' WHERE id = 'x';
UPDATE aplicativos SET pacote_android = 'notion.id' WHERE id = 'notion';
UPDATE aplicativos SET pacote_android = 'com.amazon.kindle' WHERE id = 'kindle';
UPDATE aplicativos SET pacote_android = 'com.ichi2.anki' WHERE id = 'anki';
UPDATE aplicativos SET pacote_android = 'com.google.android.dialer' WHERE id = 'telefone';
UPDATE aplicativos SET pacote_android = 'com.google.android.apps.messaging' WHERE id = 'mensagens';
