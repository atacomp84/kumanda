const fs = require('fs'), path = require('path');
const assert = require('assert/strict');
const { Istemci } = require('./istemci');
const { uyu, bekle, Ssdp } = require('./sahte/ortak');
const Lg = require('./sahte/lg'), Samsung = require('./sahte/samsung'), Atv = require('./sahte/androidtv'), Roku = require('./sahte/roku'), Sony = require('./sahte/sony'), Philips = require('./sahte/philips');

// Arayüzdeki bütün düğmeler (yeni düğme eklenirse kendiliğinden teste girer)
const html = fs.readFileSync(path.join(__dirname, '../web/public/index.html'), 'utf8');
const DUGMELER = [...new Set([...html.matchAll(/data-key="([A-Z_0-9]+)"/g)].map((m) => m[1]))].filter((k) => !['POWER', 'BACKSPACE'].includes(k));
const UYGULAMALAR = { youtube: 'YouTube', netflix: 'Netflix', prime: 'Prime Video', disney: 'Disney+', spotify: 'Spotify' };
const TEMEL = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'OK', 'BACK', 'HOME', 'VOL_UP', 'VOL_DOWN', 'MUTE', 'CH_UP', 'CH_DOWN'];

const MARKALAR = [
  { ad: 'LG (yeni, 3001)', tur: 'lg', ip: 11, Tv: Lg, istemli: true, wol: true, tus: 'UP DOWN LEFT RIGHT ENTER BACK HOME VOLUMEUP VOLUMEDOWN MUTE CHANNELUP CHANNELDOWN', ses: true, liste: true },
  { ad: 'LG (eski, 3000)', tur: 'lg', ip: 12, Tv: Lg, sec: { eski: true }, istemli: true, wol: true, tus: 'UP DOWN LEFT RIGHT ENTER BACK HOME VOLUMEUP VOLUMEDOWN MUTE CHANNELUP CHANNELDOWN', ses: true },
  { ad: 'Samsung (8002, token)', tur: 'samsung', ip: 13, Tv: Samsung, istemli: true, wol: true, tus: 'KEY_UP KEY_DOWN KEY_LEFT KEY_RIGHT KEY_ENTER KEY_RETURN KEY_HOME KEY_VOLUP KEY_VOLDOWN KEY_MUTE KEY_CHUP KEY_CHDOWN' },
  { ad: 'Samsung (eski, 8001)', tur: 'samsung', ip: 14, Tv: Samsung, sec: { eski: true }, istemli: true, wol: true, tokensiz: true, tus: 'KEY_UP KEY_DOWN KEY_LEFT KEY_RIGHT KEY_ENTER KEY_RETURN KEY_HOME KEY_VOLUP KEY_VOLDOWN KEY_MUTE KEY_CHUP KEY_CHDOWN' },
  ...['TLSv1.2', 'TLSv1.3'].map((t, i) => ({ ad: `Android TV (${t})`, tur: 'androidtv', ip: 15 + i, Tv: Atv, sec: { tls: t }, pin: (tv) => tv.kod, yanlisPin: 'ZZZZZZ', ayrintiliKod: true, tus: 'DPAD_UP DPAD_DOWN DPAD_LEFT DPAD_RIGHT DPAD_CENTER BACK HOME VOLUME_UP VOLUME_DOWN VOLUME_MUTE CHANNEL_UP CHANNEL_DOWN' })),
  { ad: 'Roku', tur: 'roku', ip: 17, Tv: Roku, tus: 'Up Down Left Right Select Back Home VolumeUp VolumeDown VolumeMute ChannelUp ChannelDown' },
  { ad: 'Sony Bravia', tur: 'sony', ip: 18, Tv: Sony, pin: (tv) => tv.psk, yanlisPin: '9999', tus: 'Up Down Left Right Confirm Return Home VolumeUp VolumeDown Mute ChannelUp ChannelDown', ses: true, liste: true },
  { ad: 'Philips (Android, PIN)', tur: 'philips', ip: 19, Tv: Philips, sec: { android: true }, yazisiz: true, yalniz: 'java', pin: (tv) => tv.pin, yanlisPin: '0000', tus: 'CursorUp CursorDown CursorLeft CursorRight Confirm Back Home VolumeUp VolumeDown Mute ChannelStepUp ChannelStepDown', ses: true, liste: true },
  { ad: 'Philips (Android, diğer imza)', tur: 'philips', ip: 19, Tv: Philips, sec: { android: true, imza: 'ham' }, yazisiz: true, yalniz: 'java', kisa: true, pin: (tv) => tv.pin, tus: 'CursorUp CursorDown CursorLeft CursorRight Confirm Back Home VolumeUp VolumeDown Mute ChannelStepUp ChannelStepDown' },
  { ad: "Philips (Android'siz, v6)", tur: 'philips', ip: 19, Tv: Philips, yazisiz: true, yalniz: 'java', dial: true, tus: 'CursorUp CursorDown CursorLeft CursorRight Confirm Back Home VolumeUp VolumeDown Mute ChannelStepUp ChannelStepDown', ses: true },
  { ad: 'Philips (eski, v1)', tur: 'philips', ip: 19, Tv: Philips, sec: { surum: 1 }, yazisiz: true, yalniz: 'java', dial: true, kisa: true, tus: 'CursorUp CursorDown CursorLeft CursorRight Confirm Back Home VolumeUp VolumeDown Mute ChannelStepUp ChannelStepDown' },
];

const sonuc = []; // {marka, uyg, test, ok, hata}
async function dene(marka, uyg, test, f, ist) {
  const t0 = Date.now();
  try {
    await f(); sonuc.push({ marka, uyg, test, ok: true }); console.log(`  ✓ ${test} (${Date.now() - t0} ms)`);
    return true;
  } catch (e) {
    sonuc.push({ marka, uyg, test, ok: false, hata: e.message }); console.log(`  ✗ ${test}\n      ${String(e.message).split('\n').join('\n      ')}`);
    if (process.env.GUNLUK && ist) console.log((await ist.gunluk().catch(() => '')).split('\n').slice(-25).map((s) => '      | ' + s).join('\n'));
    return false;
  }
}

async function eslestir(ist, tv, b, id) {
  if (b.pin) { await ist.bekleDurum(id, 'pairing'); await ist.iste({ t: 'pin', id, pin: b.pin(tv) }); }
  await ist.bekleDurum(id, 'connected');
}

async function markaTesti(b, uyg, ssdp) {
  console.log(`\n${b.ad} — ${uyg}`);
  const tv = new b.Tv('192.168.77.' + b.ip, b.sec), ist = new Istemci(uyg);
  const T = (ad, f) => dene(b.ad, uyg, ad, f, ist);
  if (b.dial) ssdp.duyurular[tv.ip] = [{ st: 'urn:dial-multiscreen-org:service:dial:1', location: `http://${tv.ip}:56789/dd.xml` }, { st: 'urn:schemas-upnp-org:service:AVTransport:1', location: `http://${tv.ip}:56789/dd.xml` }];
  try {
    await tv.ac(); await ist.ac();
    let id;
    const bagli = await T('IP ile ekleme, tür algılama, eşleştirme', async () => {
      id = (await ist.iste({ t: 'add', host: tv.ip, type: 'auto' })).id;
      assert.equal(ist.cihaz(id).type, b.tur);
      if (b.istemli) { await ist.bekleDurum(id, uyg === 'node' && b.tur === 'lg' ? 'connected' : 'pairing', 5000).catch((e) => { if (b.tur !== 'lg') throw e; }); }
      if (b.yanlisPin && !(uyg === 'node' && b.ayrintiliKod)) {
        await ist.bekleDurum(id, 'pairing');
        const kod = b.ayrintiliKod ? (tv.kod.startsWith('00') ? 'FF' : '00') + tv.kod.slice(2) : b.yanlisPin;
        const o = ist.olaylar.length;
        await ist.iste({ t: 'pin', id, pin: kod }).then(() => bekle(() => ist.olaylar.slice(o).some((x) => /hatalı/.test(x.message || x.pair?.message || '')), 5000, 'yanlış kod için uyarı gelmedi'), (e) => assert.match(e.message, /hatalı|kabul edilmedi/));
        assert.notEqual(ist.durum(id).state, 'connected', 'yanlış kodla bağlandı');
      }
      await eslestir(ist, tv, b, id);
    });
    if (!bagli) return;

    await T('Temel tuşlar doğru gidiyor', async () => {
      tv.temizle();
      for (const k of TEMEL) await ist.iste({ t: 'key', id, key: k });
      await bekle(() => tv.tuslar().length >= TEMEL.length, 3000, () => 'TV\'ye ulaşan: ' + tv.tuslar());
      assert.deepEqual(tv.tuslar(), b.tus.split(' '));
    });
    if (b.kisa) { await gucTesti(); return; }

    await T('Arayüzdeki hiçbir düğme sessizce kaybolmuyor', async () => {
      const kayip = [];
      for (const k of DUGMELER) {
        tv.temizle();
        try { await ist.iste({ t: 'key', id, key: k }); } catch { continue; } // açık hata mesajı kabul
        await bekle(() => tv.log.some((x) => x.tur === 'tus' || x.tur === 'istek'), 1000).catch(() => kayip.push(k));
      }
      assert.deepEqual(kayip, [], 'TV\'nin tanımadığı, kullanıcıya da bildirilmeyen tuşlar');
    });

    if (!b.yazisiz) await T('Klavye: Türkçe, emoji, silme, Enter', async () => {
      tv.yazi = ''; tv.odakla(true); await uyu(200);
      await ist.iste({ t: 'textReset', id, text: '' });
      let s = '';
      for (const c of ['İ', 'ğ', 'ü', 'ş', 'ı', 'ö', 'ç', ' ', 'a&b', '+%/', '😀', 'z']) { s += c; await ist.iste({ t: 'text', id, text: s }); }
      await bekle(() => tv.yazi === s, 3000, () => `beklenen "${s}", TV'de "${tv.yazi}"`);
      for (const y of [s.slice(0, -3), 'İğüş', 'İğde']) { await ist.iste({ t: 'text', id, text: y }); await bekle(() => tv.yazi === y, 3000, () => `beklenen "${y}", TV'de "${tv.yazi}"`); }
      tv.temizle(); await ist.iste({ t: 'enter', id });
      await bekle(() => tv.log.some((x) => x.tur === 'enter' || (x.tur === 'tus' && x.ad === 'Confirm')), 2000, 'Enter ulaşmadı');
      await ist.iste({ t: 'text', id, text: 'x' }); await ist.iste({ t: 'text', id, text: '' });
      await uyu(200); assert.ok(!tv.log.some((x) => x.tur === 'hata'), JSON.stringify(tv.son('hata')));
      tv.odakla(false);
    });

    await T('Uygulama açma', async () => {
      if (b.dial) await bekle(() => ist.cihaz(id).caps.launchApps?.length === 2, 8000, () => 'DIAL uygulamaları bulunamadı: ' + JSON.stringify(ist.cihaz(id).caps));
      for (const [k, ad] of Object.entries(UYGULAMALAR)) {
        if (b.dial && !ist.cihaz(id).caps.launchApps.includes(k)) continue;
        tv.temizle(); await ist.iste({ t: 'launch', id, app: k });
        await bekle(() => tv.son('uygulama')?.ad === ad, 3000, () => `${k}: ${JSON.stringify(tv.log)}`);
      }
    });
    if (['roku', 'lg', 'sony'].includes(b.tur)) await T('TV\'de olmayan uygulama hata veriyor', () => assert.rejects(ist.iste({ t: 'launch', id, app: 'olmayan-uygulama' })));

    if (uyg === 'java' && b.tur !== 'sony' && !b.sec?.android) await T('YouTube bağlantısı paylaşma', async () => {
      tv.temizle(); await ist.iste({ t: 'openUrl', id, url: 'https://youtu.be/dQw4w9WgXcQ?si=x' });
      await bekle(() => /dQw4w9WgXcQ/.test(JSON.stringify(tv.son('uygulama'))), 3000, () => JSON.stringify(tv.log));
    });
    if (b.ses && uyg === 'java') await T('Ses çubuğu ve sessiz', async () => {
      await ist.iste({ t: 'volumeSet', id, volume: 40 });
      assert.equal(tv.ses, b.tur === 'philips' ? 24 : 40);
      assert.equal((await ist.iste({ t: 'volumeGet', id })).volume, 40);
      await ist.iste({ t: 'muteSet', id, mute: true });
      await bekle(() => tv.sessiz || tv.tuslar().includes('Mute'), 1000, 'sessiz ulaşmadı');
    });
    if (b.liste && uyg === 'java') await T('Kaynak ve uygulama listesi', async () => {
      const l = await ist.iste({ t: 'lists', id });
      assert.equal(l.apps.length, 5);
      if (b.tur === 'philips') return;
      assert.equal(l.inputs[0].connected, true);
      await ist.iste({ t: 'switchInput', id, input: l.inputs[0].id }); assert.equal(tv.son('kaynak').id, l.inputs[0].id);
      await ist.iste({ t: 'launch', id, app: l.apps[1].id }); assert.equal(tv.son('uygulama').ad, 'Netflix');
    });
    if (b.tur === 'lg' && uyg === 'java') await T('Kanal listesi, fare imleci', async () => {
      const c = await ist.iste({ t: 'channels', id }); assert.equal(c.items[0].name, 'TRT 1');
      await ist.iste({ t: 'openChannel', id, channel: c.items[0].id }); assert.equal(tv.son('kanal').id, 'k1');
      await ist.iste({ t: 'pointer', id, action: 'move', dx: 5.4, dy: -3 }); await ist.iste({ t: 'pointer', id, action: 'click' });
      await bekle(() => tv.son('imlec')?.type === 'click', 1000); assert.ok(tv.log.some((x) => x.dx === '5' && x.dy === '-3'));
    });
    if ((b.tur === 'lg' || b.dial) && uyg === 'java') await T('Fotoğraf gösterme (TV dosyayı telefondan indirebiliyor)', async () => {
      tv.temizle(); await ist.iste({ t: '_cast', id, mime: 'image/jpeg', veri: '0123456789' });
      const url = tv.son('medya').url;
      assert.equal(await (await fetch(url)).text(), '0123456789');
      const r = await fetch(url, { headers: { range: 'bytes=2-4' } }); assert.equal(r.status, 206); assert.equal(await r.text(), '234');
      await ist.iste({ t: 'castStop', id });
      assert.ok(tv.son('medyaDur') || tv.son('dlna')?.a === 'Stop');
    });

    await T('Bağlantı kopunca kendiliğinden toparlıyor', async () => {
      tv.kopar(); await uyu(300); tv.temizle();
      if (uyg === 'node') await bekle(() => ist.durum(id).state === 'connected', 20000, 'yeniden bağlanmadı'); // Node 15 sn'de bir dener
      await ist.iste({ t: 'key', id, key: 'UP' });
      await bekle(() => tv.tuslar().includes(b.tus.split(' ')[0]), 3000, 'tuş ulaşmadı');
    });

    await T('Uygulama yeniden açılınca onaysız bağlanıyor', async () => {
      const once = tv.istem; await ist.yenidenAc();
      await ist.bekleDurum(id, 'connected', 12000).catch(async (e) => {
        if (!b.tokensiz) throw e;
        await ist.iste({ t: 'connect', id }); await ist.bekleDurum(id, 'connected'); throw new Error('kendiliğinden bağlanmadı; TV\'ye elle dokunmak gerekti');
      });
      assert.equal(tv.istem, once, 'TV yeniden onay istedi');
    });

    await gucTesti();

    if (b.tur === 'androidtv' && uyg === 'java') await T('TV eşleşmeyi unutunca yeniden kod isteniyor', async () => {
      await ist.yenidenAc(); await ist.bekleDurum(id, 'connected'); // açma sonrası 90 sn'lik "TV açılıyor" süresini sıfırla
      await tv.unut();
      await bekle(async () => { // kullanıcı hata gördükçe "Bağlan"a basar
        if (ist.durum(id).state === 'pairing') return true;
        if (ist.durum(id).state === 'error') await ist.iste({ t: 'connect', id });
        await uyu(500);
      }, 25000, () => 'yeniden kod istenmedi, kullanıcı takılı kaldı: ' + JSON.stringify(ist.durum(id)));
      await eslestir(ist, tv, b, id);
    });

    if (uyg === 'java') await T('TV fişten çekilince anlaşılır hata / adres takibi', async () => {
      await ist.yenidenAc(); await ist.bekleDurum(id, 'connected');
      await tv.kapat(); await uyu(200);
      await ist.iste({ t: 'key', id, key: 'UP' }).then(() => { throw new Error('kapalı TV\'ye tuş gitmiş göründü'); }, () => {});
      await bekle(() => ist.durum(id).state === 'error', 12000, () => 'durum: ' + JSON.stringify(ist.durum(id)));
      assert.doesNotMatch(ist.durum(id).message, /Exception|Connection refused|Failed to connect/, 'ham hata metni');
      assert.match(await ist.gunluk(), /TV ağda aranıyor/, 'IP\'si değişmiş olabilir diye ağda aramadı');
    });

    async function gucTesti() {
      await T('Kapatma ve yeniden açma', async () => {
        await ist.iste({ t: 'key', id, key: 'POWER' }); await bekle(() => !tv.ekran, 3000, 'TV kapanmadı');
        await uyu(1500);
        await ist.iste({ t: 'key', id, key: 'POWER' }); await bekle(() => tv.ekran, 4000, 'ikinci basışta TV açılmadı');
        if (b.wol) assert.ok(tv.son('wol'), 'Wake-on-LAN gelmedi');
        await ist.bekleDurum(id, 'connected', 20000); tv.temizle();
        await ist.iste({ t: 'key', id, key: 'UP' }); await bekle(() => tv.tuslar().length, 3000, 'açıldıktan sonra tuş ulaşmadı');
      });
    }
  } finally { await ist.sil(); await tv.bitir(); delete ssdp.duyurular[tv.ip]; }
}

async function redTesti(uyg) {
  console.log(`\nReddetme ve kısıtlar — ${uyg}`);
  for (const [ad, Tv, ip, sec] of [['LG', Lg, 11, { onay: 'red' }], ['Samsung', Samsung, 13, { onay: 'red' }]]) {
    const tv = new Tv('192.168.77.' + ip, sec), ist = new Istemci(uyg);
    try {
      await tv.ac(); await ist.ac();
      await dene(ad, uyg, `${ad}: TV'de "Reddet" seçilince hata gösteriliyor`, async () => {
        const { id } = await ist.iste({ t: 'add', host: tv.ip, type: 'auto' });
        await ist.bekleDurum(id, 'error'); assert.ok(ist.durum(id).message);
      }, ist);
    } finally { await ist.sil(); await tv.bitir(); }
  }
  const tv = new Roku('192.168.77.17', { kisitli: true }), ist = new Istemci(uyg);
  try {
    await tv.ac(); await ist.ac();
    await dene('Roku', uyg, 'Roku: mobil kontrol kapalıysa açıklama veriliyor', async () => {
      const { id } = await ist.iste({ t: 'add', host: tv.ip, type: 'auto' }); await ist.bekleDurum(id, 'connected');
      await assert.rejects(ist.iste({ t: 'key', id, key: 'UP' }), /Mobil uygulamalarla kontrol/);
    }, ist);
  } finally { await ist.sil(); await tv.bitir(); }
}

async function kesifTesti(ssdp) {
  console.log('\nAğda TV arama — java');
  const tvler = [[Lg, 11, 'lg'], [Samsung, 13, 'samsung'], [Atv, 15, 'androidtv'], [Roku, 17, 'roku'], [Sony, 18, 'sony'], [Philips, 19, 'philips']].map(([Tv, ip, tur]) => Object.assign(new Tv('192.168.77.' + ip), { tur }));
  let ist = new Istemci('java');
  try {
    for (const t of tvler) await t.ac();
    await ist.ac();
    await dene('Arama', 'java', 'Kendini duyurmayan 6 TV de bulunuyor, türleri doğru', async () => {
      const r = await ist.iste({ t: 'discover' }, 25000);
      assert.deepEqual(Object.fromEntries(r.items.map((x) => [x.host, x.type]).sort()), Object.fromEntries(tvler.map((t) => [t.ip, t.tur])));
    }, ist);
    for (const [T2, eski, yeni] of [[Roku, 17, 16], [Lg, 11, 12]]) {
      const tur = tvler.find((t) => t instanceof T2).tur;
      await ist.sil(); ist = new Istemci('java'); await ist.ac(); // ağ taraması 40 sn önbellekte kalır
      await dene('Arama', 'java', `IP'si değişen TV yeniden bulunuyor (${tur})`, async () => {
        const e = tvler.find((t) => t instanceof T2), { id } = await ist.iste({ t: 'add', host: e.ip, type: tur });
        await ist.bekleDurum(id, 'connected');
        await e.kapat(); const y = new T2('192.168.77.' + yeni); y.anahtarlar = e.anahtarlar; await y.ac(); tvler.push(y);
        await ist.iste({ t: 'key', id, key: 'UP' }).catch(() => {});
        await bekle(() => ist.cihaz(id).host === y.ip && ist.durum(id).state === 'connected', 25000, () => 'hâlâ ' + ist.cihaz(id).host + ' ' + JSON.stringify(ist.durum(id)));
      }, ist);
    }
  } finally { await ist.sil(); for (const t of tvler) await t.bitir(); }
}

(async () => {
  const [a, f] = process.argv.slice(2);
  const uygulamalar = ['java', 'node'].includes(a) ? [a] : ['java', 'node'];
  const suz = (f || (['java', 'node'].includes(a) ? '' : a) || '').toLowerCase();
  const ssdp = new Ssdp(); await ssdp.ac([11, 12, 13, 14, 15, 16, 17, 18, 19].map((i) => '192.168.77.' + i));
  for (const uyg of uygulamalar) {
    for (const b of MARKALAR) if (b.ad.toLowerCase().includes(suz) && (!b.yalniz || b.yalniz === uyg)) await markaTesti(b, uyg, ssdp);
    if (!suz) await redTesti(uyg);
  }
  if (uygulamalar.includes('java') && (!suz || suz === 'arama')) await kesifTesti(ssdp);
  const kalan = sonuc.filter((s) => !s.ok);
  console.log(`\n${sonuc.length - kalan.length}/${sonuc.length} test geçti`);
  kalan.forEach((s) => console.log(`  ✗ [${s.uyg}] ${s.marka}: ${s.test}`));
  process.exit(kalan.length || !sonuc.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
