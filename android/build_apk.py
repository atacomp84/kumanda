#!/usr/bin/env python3
"""
Akıllı Kumanda APK oluşturucu — Android SDK / Gradle olmadan.

Adımlar: javac -> dx (classes.dex) -> ikili AndroidManifest.xml -> resources.arsc
         -> hizalanmış zip -> APK İmza Şeması v2.
Gerekenler: JDK, android.jar (derleme için), dalvik-dx jar, python 'cryptography'.
"""
import hashlib
import io
import os
import shutil
import struct
import subprocess
import sys
import zipfile

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.x509.oid import NameOID
import datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.environ.get("APK_TOOLS", os.path.join(ROOT, "tools"))
ANDROID_JAR = os.path.join(TOOLS, "android-35.jar")
DX_JAR = os.path.join(TOOLS, "dx.jar")
WEB_DIR = os.environ.get("WEB_DIR", os.path.join(ROOT, "..", "web", "public"))
BUILD = os.path.join(ROOT, "build")
OUT = os.path.join(ROOT, "AkilliKumanda.apk")

PACKAGE = "com.akilli.kumanda"
VERSION_CODE = 25
VERSION_NAME = "2.6.7"
MIN_SDK, TARGET_SDK = 26, 34
ICON_ID = 0x7F010000  # mipmap/ic_launcher
LABEL_ID = 0x7F020000  # string/app_name: telefonun diline göre uygulama adı
APP_NAMES = {"": "Smart Remote", "tr": "Akıllı Kumanda", "de": "Smart-Fernbedienung",
             "fr": "Télécommande intelligente", "es": "Mando inteligente", "ru": "Умный пульт"}

# android.R.attr kimlikleri (android.jar'dan)
A = {
    "theme": 16842752, "label": 16842753, "icon": 16842754, "name": 16842755, "exported": 16842768,
    "screenOrientation": 16842782, "configChanges": 16842783, "versionCode": 16843291, "versionName": 16843292,
    "minSdkVersion": 16843276, "windowSoftInputMode": 16843307, "targetSdkVersion": 16843376,
    "excludeFromRecents": 16842775, "launchMode": 16842781, "mimeType": 16842790, "noHistory": 16843309,
    "compileSdkVersion": 16844146, "compileSdkVersionCodename": 16844147,
    "allowBackup": 16843392, "hardwareAccelerated": 16843475, "supportsRtl": 16843695, "usesCleartextTraffic": 16844012,
}
THEME_MATERIAL_NOACTIONBAR = 16974382
THEME_NODISPLAY = 16973909
ANDROID_NS = "http://schemas.android.com/apk/res/android"

T_REF, T_STRING, T_INT_DEC, T_INT_HEX, T_BOOL = 0x01, 0x03, 0x10, 0x11, 0x12


# ---------------------------------------------------------------- string pool
def string_pool(strings):
    offsets, data = [], bytearray()
    for s in strings:
        offsets.append(len(data))
        u = s.encode("utf-16-le")
        n = len(u) // 2
        assert n < 0x8000
        data += struct.pack("<H", n) + u + b"\x00\x00"
    while len(data) % 4:
        data += b"\x00"
    header_size = 28
    strings_start = header_size + 4 * len(strings)
    size = strings_start + len(data)
    out = struct.pack("<HHIIIIII", 0x0001, header_size, size, len(strings), 0, 0, strings_start, 0)
    out += b"".join(struct.pack("<I", o) for o in offsets) + data
    return out


# ---------------------------------------------------------------- binary XML
class E:
    def __init__(self, tag, attrs=None, children=None):
        self.tag, self.attrs, self.children = tag, attrs or [], children or []


def a(name, typ, value, ns=True):
    """ns=True -> android: önekli öznitelik"""
    return (name, typ, value, ns)


def axml(root):
    res_names, other = [], []

    def collect(e):
        for (n, t, v, ns) in e.attrs:
            if ns and n not in res_names:
                res_names.append(n)
        for c in e.children:
            collect(c)
    collect(root)

    def add(s):
        if s not in res_names and s not in other:
            other.append(s)

    add("android")
    add(ANDROID_NS)

    def collect2(e):
        add(e.tag)
        for (n, t, v, ns) in e.attrs:
            if not ns:
                add(n)
            if t == T_STRING:
                add(v)
        for c in e.children:
            collect2(c)
    collect2(root)
    strings = res_names + other
    idx = {s: i for i, s in enumerate(strings)}

    chunks = bytearray()
    resmap = b"".join(struct.pack("<I", A[n]) for n in res_names)
    chunks += struct.pack("<HHI", 0x0180, 8, 8 + len(resmap)) + resmap
    line = [1]

    def node_header(typ, size):
        line[0] += 1
        return struct.pack("<HHIII", typ, 16, size, line[0], 0xFFFFFFFF)

    ns_body = struct.pack("<II", idx["android"], idx[ANDROID_NS])
    chunks += node_header(0x0100, 16 + len(ns_body)) + ns_body

    def emit(e):
        attrs = sorted(e.attrs, key=lambda x: A.get(x[0], 0xFFFFFFFF) if x[3] else 0)
        attr_bytes = bytearray()
        for (n, t, v, ns) in attrs:
            ns_i = idx[ANDROID_NS] if ns else 0xFFFFFFFF
            if t == T_STRING:
                raw, data = idx[v], idx[v]
            elif t == T_BOOL:
                raw, data = 0xFFFFFFFF, 0xFFFFFFFF if v else 0
            else:
                raw, data = 0xFFFFFFFF, v
            attr_bytes += struct.pack("<IIIHBBI", ns_i, idx[n], raw, 8, 0, t, data)
        body = struct.pack("<IIHHHHHH", 0xFFFFFFFF, idx[e.tag], 20, 20, len(attrs), 0, 0, 0) + attr_bytes
        chunks.extend(node_header(0x0102, 16 + len(body)) + body)
        for c in e.children:
            emit(c)
        end = struct.pack("<II", 0xFFFFFFFF, idx[e.tag])
        chunks.extend(node_header(0x0103, 16 + len(end)) + end)
    emit(root)
    chunks += node_header(0x0101, 16 + len(ns_body)) + ns_body

    pool = string_pool(strings)
    body = pool + bytes(chunks)
    return struct.pack("<HHI", 0x0003, 8, 8 + len(body)) + body


def manifest():
    perms = ["INTERNET", "ACCESS_NETWORK_STATE", "ACCESS_WIFI_STATE", "CHANGE_WIFI_MULTICAST_STATE", "VIBRATE",
             "WAKE_LOCK", "SCHEDULE_EXACT_ALARM", "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED"]
    config_changes = 0x0080 | 0x0020 | 0x0400 | 0x0010 | 0x0100 | 0x0800 | 0x0200  # orientation|keyboardHidden|screenSize|keyboard|screenLayout|smallestScreenSize|uiMode
    return E("manifest", [
        a("compileSdkVersion", T_INT_DEC, 35),
        a("compileSdkVersionCodename", T_STRING, "15"),
        a("package", T_STRING, PACKAGE, ns=False),
        a("platformBuildVersionCode", T_INT_DEC, 35, ns=False),
        a("platformBuildVersionName", T_STRING, "15", ns=False),
        a("versionCode", T_INT_DEC, VERSION_CODE),
        a("versionName", T_STRING, VERSION_NAME),
    ], [
        E("uses-sdk", [a("minSdkVersion", T_INT_DEC, MIN_SDK), a("targetSdkVersion", T_INT_DEC, TARGET_SDK)]),
        *[E("uses-permission", [a("name", T_STRING, "android.permission." + p)]) for p in perms],
        E("application", [
            a("label", T_REF, LABEL_ID),
            a("icon", T_REF, ICON_ID),
            a("theme", T_REF, THEME_MATERIAL_NOACTIONBAR),
            a("allowBackup", T_BOOL, True),
            a("hardwareAccelerated", T_BOOL, True),
            a("supportsRtl", T_BOOL, True),
            a("usesCleartextTraffic", T_BOOL, True),
        ], [
            E("activity", [
                a("name", T_STRING, PACKAGE + ".MainActivity"),
                a("exported", T_BOOL, True),
                a("configChanges", T_INT_HEX, config_changes),
                a("windowSoftInputMode", T_INT_HEX, 0x10),  # adjustResize
                a("launchMode", T_INT_DEC, 2),  # singleTask: paylaşılan bağlantı açık ekrana gelsin
            ], [
                E("intent-filter", [], [
                    E("action", [a("name", T_STRING, "android.intent.action.MAIN")]),
                    E("category", [a("name", T_STRING, "android.intent.category.LAUNCHER")]),
                ]),
                E("intent-filter", [], [  # "Paylaş" menüsü: bağlantıyı TV'de aç
                    E("action", [a("name", T_STRING, "android.intent.action.SEND")]),
                    E("category", [a("name", T_STRING, "android.intent.category.DEFAULT")]),
                    E("data", [a("mimeType", T_STRING, "text/plain")]),
                ]),
                E("intent-filter", [], [  # Galeriden "Paylaş": fotoğraf/videoyu TV'de göster
                    E("action", [a("name", T_STRING, "android.intent.action.SEND")]),
                    E("category", [a("name", T_STRING, "android.intent.category.DEFAULT")]),
                    E("data", [a("mimeType", T_STRING, "image/*")]),
                    E("data", [a("mimeType", T_STRING, "video/*")]),
                ]),
            ]),
            E("activity", [
                a("name", T_STRING, PACKAGE + ".ShortcutActivity"),
                a("exported", T_BOOL, True),
                a("theme", T_REF, THEME_NODISPLAY),
                a("excludeFromRecents", T_BOOL, True),
                a("noHistory", T_BOOL, True),
            ]),
            E("receiver", [a("name", T_STRING, PACKAGE + ".ActionReceiver"), a("exported", T_BOOL, False)]),
            E("receiver", [a("name", T_STRING, PACKAGE + ".BootReceiver"), a("exported", T_BOOL, True)], [
                E("intent-filter", [], [E("action", [a("name", T_STRING, "android.intent.action.BOOT_COMPLETED")])]),
            ]),
            E("receiver", [a("name", T_STRING, PACKAGE + ".TimerReceiver"), a("exported", T_BOOL, False)]),
        ]),
    ])


# ---------------------------------------------------------------- resources.arsc
def arsc(icon_path_in_apk, density):
    """İki kaynak türü: mipmap/ic_launcher (simge) ve string/app_name (dile göre uygulama adı)."""
    names = list(APP_NAMES.items())  # [(dil, ad)], ilki ("") varsayılan
    gpool = string_pool([icon_path_in_apk] + [n for _, n in names])
    type_pool = string_pool(["mipmap", "string"])
    key_pool = string_pool(["ic_launcher", "app_name"])

    def spec(type_id, flags):
        return struct.pack("<HHIBBHI", 0x0202, 16, 16 + 4, type_id, 0, 0, 1) + struct.pack("<I", flags)

    def type_chunk(type_id, key, str_index, lang="", dens=0):
        config = bytearray(64)
        struct.pack_into("<I", config, 0, 64)
        if lang:
            config[8:10] = lang.encode("ascii")
        struct.pack_into("<H", config, 14, dens)
        entries = struct.pack("<HHI", 8, 0, key) + struct.pack("<HBBI", 8, 0, T_STRING, str_index)
        header_size = 8 + 4 + 4 + 4 + 64
        entries_start = header_size + 4
        c = struct.pack("<HHIBBHII", 0x0201, header_size, entries_start + len(entries), type_id, 0, 0, 1, entries_start)
        return c + bytes(config) + struct.pack("<I", 0) + entries

    body_types = spec(1, 0) + type_chunk(1, 0, 0, dens=density)
    body_types += spec(2, 0x0004)  # CONFIG_LOCALE
    for i, (lang, _) in enumerate(names):
        body_types += type_chunk(2, 1, 1 + i, lang=lang)

    name = PACKAGE.encode("utf-16-le").ljust(256, b"\x00")
    pkg_header = 288
    type_off = pkg_header
    key_off = type_off + len(type_pool)
    pkg_body = type_pool + key_pool + body_types
    pkg = struct.pack("<HHII", 0x0200, pkg_header, pkg_header + len(pkg_body), 0x7F) + name
    pkg += struct.pack("<IIIII", type_off, 2, key_off, 2, 0)
    assert len(pkg) == pkg_header
    pkg += pkg_body

    body = gpool + pkg
    return struct.pack("<HHII", 0x0002, 12, 12 + len(body), 1) + body


# ---------------------------------------------------------------- zip (hizalı)
def build_zip(entries):
    """entries: list of (name, bytes, stored: bool)"""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, data, stored in entries:
            zi = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            zi.create_system = 0
            zi.external_attr = 0
            if stored:
                zi.compress_type = zipfile.ZIP_STORED
                align = 4096 if name.endswith(".so") else 4
                off = buf.tell() + 30 + len(name.encode())
                pad = (align - (off + 6) % align) % align
                zi.extra = struct.pack("<HHH", 0xD935, 2 + pad, align) + b"\x00" * pad
            else:
                zi.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(zi, data, compresslevel=9 if not stored else None)
    return buf.getvalue()


# ---------------------------------------------------------------- APK Signature Scheme v2
def lp(b):
    return struct.pack("<I", len(b)) + b


def sign_v2(apk, key, cert_der):
    eocd = apk.rfind(b"PK\x05\x06")
    cd_off = struct.unpack_from("<I", apk, eocd + 16)[0]
    contents, cd, eocd_b = apk[:cd_off], apk[cd_off:eocd], bytearray(apk[eocd:])

    def chunk_digests(data):
        out = []
        for i in range(0, len(data), 1 << 20):
            c = data[i:i + (1 << 20)]
            out.append(hashlib.sha256(b"\xa5" + struct.pack("<I", len(c)) + c).digest())
        return out
    digests = chunk_digests(contents) + chunk_digests(cd) + chunk_digests(bytes(eocd_b))
    top = hashlib.sha256(b"\x5a" + struct.pack("<I", len(digests)) + b"".join(digests)).digest()

    ALG = 0x0103  # RSASSA-PKCS1-v1_5 + SHA2-256
    digest_seq = lp(lp(struct.pack("<I", ALG) + lp(top)))
    certs = lp(lp(cert_der))
    signed_data = digest_seq + certs + lp(b"")
    sig = key.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    signer = lp(signed_data) + lp(lp(struct.pack("<I", ALG) + lp(sig))) + lp(pub)
    value = lp(lp(signer))
    pair = struct.pack("<I", 0x7109871A) + value
    pairs = struct.pack("<Q", len(pair)) + pair
    block_size = len(pairs) + 8 + 16
    block = struct.pack("<Q", block_size) + pairs + struct.pack("<Q", block_size) + b"APK Sig Block 42"
    struct.pack_into("<I", eocd_b, 16, cd_off + len(block))
    return contents + block + cd + bytes(eocd_b)


def _mf_line(text):
    """JAR manifest satırı: 72 bayttan uzunsa ' ' ile devam satırına böl"""
    b = text.encode("utf-8")
    out, first = [], True
    while b:
        n = 72 if first else 71
        out.append((b"" if first else b" ") + b[:n])
        b = b[n:]
        first = False
    return b"\r\n".join(out) + b"\r\n"


def v1_files(entries, key, cert_der):
    """entries: (ad, veri, stored) listesi -> META-INF dosyaları"""
    from cryptography.hazmat.primitives.serialization import pkcs7
    import base64
    b64 = lambda d: base64.b64encode(d).decode()
    head = _mf_line("Manifest-Version: 1.0") + _mf_line("Created-By: 1.0 (Akilli Kumanda)") + b"\r\n"
    sections = []
    for name, data, _ in entries:
        sec = _mf_line("Name: " + name) + _mf_line("SHA-256-Digest: " + b64(hashlib.sha256(data).digest())) + b"\r\n"
        sections.append((name, sec))
    mf = head + b"".join(sec for _, sec in sections)
    sf = (_mf_line("Signature-Version: 1.0") + _mf_line("Created-By: 1.0 (Akilli Kumanda)")
          + _mf_line("SHA-256-Digest-Manifest: " + b64(hashlib.sha256(mf).digest()))
          + _mf_line("SHA-256-Digest-Manifest-Main-Attributes: " + b64(hashlib.sha256(head).digest()))
          + _mf_line("X-Android-APK-Signed: 2") + b"\r\n")
    for name, sec in sections:
        sf += _mf_line("Name: " + name) + _mf_line("SHA-256-Digest: " + b64(hashlib.sha256(sec).digest())) + b"\r\n"
    cert = x509.load_der_x509_certificate(cert_der)
    rsa_sig = (pkcs7.PKCS7SignatureBuilder().set_data(sf).add_signer(cert, key, hashes.SHA256())
               .sign(serialization.Encoding.DER, [pkcs7.PKCS7Options.DetachedSignature, pkcs7.PKCS7Options.NoCapabilities]))
    return [("META-INF/MANIFEST.MF", mf, False), ("META-INF/CERT.SF", sf, False), ("META-INF/CERT.RSA", rsa_sig, False)]


def signing_key():
    kp = os.path.join(ROOT, "imza-anahtari.pem")
    cp = os.path.join(ROOT, "imza-sertifikasi.der")
    if os.path.exists(kp) and os.path.exists(cp):
        key = serialization.load_pem_private_key(open(kp, "rb").read(), None)
        return key, open(cp, "rb").read()
    key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Akilli Kumanda"), x509.NameAttribute(NameOID.COUNTRY_NAME, "TR")])
    now = datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
            .serial_number(x509.random_serial_number()).not_valid_before(now)
            .not_valid_after(now + datetime.timedelta(days=365 * 30)).sign(key, hashes.SHA256()))
    der = cert.public_bytes(serialization.Encoding.DER)
    open(kp, "wb").write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    open(cp, "wb").write(der)
    return key, der


# ---------------------------------------------------------------- derleme
def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    err = "\n".join(l for l in (r.stderr + r.stdout).splitlines() if "Picked up" not in l and "warning" not in l.lower() and l.strip())
    if r.returncode != 0:
        print(err)
        sys.exit("HATA: " + " ".join(cmd[:2]))
    return err


def main():
    classes = os.path.join(BUILD, "apk-classes")
    shutil.rmtree(classes, ignore_errors=True)
    os.makedirs(classes)
    srcs = [os.path.join(dp, f) for dp, _, fs in os.walk(os.path.join(ROOT, "src")) for f in fs if f.endswith(".java")]
    print("1/5 javac", len(srcs), "dosya")
    run(["javac", "-nowarn", "-encoding", "UTF-8", "--release", "8", "-cp", ANDROID_JAR, "-d", classes] + srcs)
    print("2/5 dx -> classes.dex")
    dex = os.path.join(BUILD, "classes.dex")
    run(["java", "-cp", DX_JAR, "com.android.dx.command.Main", "--dex", "--min-sdk-version=" + str(MIN_SDK), "--output=" + dex, classes])

    print("3/5 manifest + kaynaklar")
    icon = open(os.path.join(ROOT, "ic_launcher.png"), "rb").read()
    entries = [
        ("AndroidManifest.xml", axml(manifest()), False),
        ("classes.dex", open(dex, "rb").read(), False),
        ("resources.arsc", arsc("res/mipmap/ic_launcher.png", 640), True),
        ("res/mipmap/ic_launcher.png", icon, True),
    ]
    for dp, _, fs in os.walk(WEB_DIR):
        for f in sorted(fs):
            if f in ("sw.js",):
                continue
            full = os.path.join(dp, f)
            rel = os.path.relpath(full, WEB_DIR).replace(os.sep, "/")
            entries.append(("assets/www/" + rel, open(full, "rb").read(), False))

    print("4/5 zip (hizalı) + v1 imzası")
    key, cert = signing_key()
    entries = entries[:1] + v1_files(entries, key, cert) + entries[1:]
    apk = build_zip(entries)
    print("5/5 imzalama (v2)")
    apk = sign_v2(apk, key, cert)
    open(OUT, "wb").write(apk)
    print("TAMAM:", OUT, len(apk), "bayt")


if __name__ == "__main__":
    main()
