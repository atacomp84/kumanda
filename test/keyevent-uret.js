// Android'in KeyEvent sınıfının masaüstü karşılığını, Android TV protokolünün kendi tuş tablosundan üretir.
const fs = require('fs'), path = require('path');
const proto = fs.readFileSync(path.join(__dirname, '../web/server/drivers/remotemessage.proto'), 'utf8');
const satirlar = [...proto.matchAll(/^\s*(KEYCODE_\w+)\s*=\s*(\d+);/gm)].map((m) => `  public static final int ${m[1]} = ${m[2]};`);
const d = path.join(process.argv[2], 'android/view');
fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(d, 'KeyEvent.java'), `package android.view;\npublic final class KeyEvent {\n${satirlar.join('\n')}\n}\n`);
