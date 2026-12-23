#!/bin/sh
# Sahte TV testleri. Kullanım: test/calistir.sh [java|node] [marka]
# Yalıtılmış bir sanal ağda çalışır; gerçek ağa ve gerçek TV'lere dokunmaz.
set -e
KOK=$(cd "$(dirname "$0")/.." && pwd)
CIKTI="$KOK/test/build"
JSON="$CIKTI/json.jar"
JSON_SHA=3cf6cd6892e32e2b4c1c39e0f52f5248a2f5b37646fdfbb79a66b46b618414ed
for k in node javac java openssl unshare ip curl; do
  command -v $k >/dev/null || { echo "Eksik program: $k (Linux, Node 20+, JDK 17+, openssl, iproute2 gerekir)"; exit 2; }
done
mkdir -p "$CIKTI"
[ -d "$KOK/web/node_modules/ws" ] || (cd "$KOK/web" && npm ci --silent)
[ -f "$JSON" ] || curl -fsSL -o "$JSON" https://repo1.maven.org/maven2/org/json/json/20240303/json-20240303.jar
echo "$JSON_SHA  $JSON" | sha256sum -c --quiet
node "$KOK/test/keyevent-uret.js" "$CIKTI/src"
S="$KOK/android/src/com/akilli/kumanda"
rm -rf "$CIKTI/classes"
# Android'e bağlı olmayan gerçek uygulama kodu + test köprüsü
javac -nowarn -encoding UTF-8 -cp "$JSON" -d "$CIKTI/classes" \
  "$S"/Core.java "$S"/*Driver.java "$S"/LgManifest.java "$S"/Discovery.java "$S"/Dial.java "$S"/Dlna.java \
  "$S"/MediaServer.java "$S"/Proto.java "$S"/Util.java "$S"/WsClient.java \
  "$KOK"/test/java/com/akilli/kumanda/*.java "$CIKTI"/src/android/view/KeyEvent.java 2>&1 | grep -vE '^(Picked up|Note:)' || true
[ -f "$CIKTI/classes/com/akilli/kumanda/TestKoprusu.class" ] || { echo "Derleme başarısız"; exit 2; }
# wlan0 = telefonun Wi-Fi'ı (192.168.77.1), TV'ler 192.168.77.11-19
exec unshare -rn sh -ec '
  ip link set lo up
  ip link add wlan0 type veth peer name karsi
  ip addr add 192.168.77.1/24 dev wlan0
  ip link set wlan0 up; ip link set karsi up
  for i in 11 12 13 14 15 16 17 18 19; do ip addr add 192.168.77.$i/32 dev lo; done
  ip route add default dev wlan0
  exec node "$@"' sh "$KOK/test/testler.js" "$@"
