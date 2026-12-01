package com.akilli.kumanda;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

/** UPnP/DLNA medya oynatıcı (DMR) denetimi: Samsung, LG, Sony, Philips ve birçok Android TV destekler. */
final class Dlna {
    private Dlna() {}

    static final String AVT = "urn:schemas-upnp-org:service:AVTransport:1";

    /** TV'nin AVTransport denetim adresini bulur; yoksa null */
    static String findControlUrl(String host, int timeoutMs) {
        Set<String> locations = new LinkedHashSet<String>();
        DatagramSocket sock = null;
        try {
            sock = new DatagramSocket();
            sock.setSoTimeout(250);
            byte[] msg = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\nST: " + AVT + "\r\n\r\n").getBytes(Util.UTF8);
            InetAddress group = InetAddress.getByName("239.255.255.250"), tv = InetAddress.getByName(host);
            for (int i = 0; i < 2; i++) {
                sock.send(new DatagramPacket(msg, msg.length, group, 1900));
                sock.send(new DatagramPacket(msg, msg.length, tv, 1900));
                Util.sleep(100);
            }
            long end = System.currentTimeMillis() + timeoutMs;
            byte[] buf = new byte[4096];
            while (System.currentTimeMillis() < end) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                try { sock.receive(p); } catch (SocketTimeoutException e) { if (!locations.isEmpty()) break; continue; }
                if (!host.equals(p.getAddress().getHostAddress())) continue;
                String text = new String(p.getData(), 0, p.getLength(), Util.UTF8);
                for (String line : text.split("\r?\n")) {
                    int i = line.indexOf(':');
                    if (i > 0 && line.substring(0, i).trim().equalsIgnoreCase("location")) locations.add(line.substring(i + 1).trim());
                }
            }
        } catch (Exception ignored) {
        } finally {
            if (sock != null) sock.close();
        }
        for (String loc : locations) {
            try {
                String ctl = controlFromDescription(loc, Util.get(loc, 3000).body);
                if (ctl != null) return ctl;
            } catch (Exception ignored) { }
        }
        return null;
    }

    static String controlFromDescription(String location, String xml) throws Exception {
        int i = xml.indexOf(AVT);
        if (i < 0) return null;
        int svcEnd = xml.indexOf("</service>", i);
        String svc = xml.substring(i, svcEnd < 0 ? xml.length() : svcEnd);
        String ctl = Util.between(svc, "<controlURL>", "</controlURL>");
        if (ctl == null) return null;
        ctl = ctl.trim();
        if (ctl.startsWith("http")) return ctl;
        String base = Util.between(xml, "<URLBase>", "</URLBase>");
        URL b = new URL(base != null && !base.trim().isEmpty() ? base.trim() : location);
        return new URL(b, ctl).toString();
    }

    static String esc(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    static String soap(String ctl, String action, String args) throws Exception {
        String body = "<?xml version=\"1.0\" encoding=\"utf-8\"?><s:Envelope xmlns:s=\"http://schemas.xmlsoap.org/soap/envelope/\" "
                + "s:encodingStyle=\"http://schemas.xmlsoap.org/soap/encoding/\"><s:Body><u:" + action + " xmlns:u=\"" + AVT + "\">"
                + args + "</u:" + action + "></s:Body></s:Envelope>";
        Map<String, String> h = new HashMap<String, String>();
        h.put("Content-Type", "text/xml; charset=\"utf-8\"");
        h.put("SOAPACTION", "\"" + AVT + "#" + action + "\"");
        Util.Resp r = Util.http("POST", ctl, h, body, 6000);
        if (r.code >= 300) {
            String code = Util.between(r.body, "<errorCode>", "</errorCode>"), desc = Util.between(r.body, "<errorDescription>", "</errorDescription>");
            throw new Exception("TV medyayı reddetti (" + action + " " + r.code + (code != null ? ", hata " + code : "") + (desc != null ? ": " + desc : "") + ")");
        }
        return r.body;
    }

    static void play(String ctl, String url, String mime, String title) throws Exception {
        boolean image = mime != null && mime.startsWith("image/");
        String didl = "<DIDL-Lite xmlns=\"urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/\" xmlns:dc=\"http://purl.org/dc/elements/1.1/\" "
                + "xmlns:upnp=\"urn:schemas-upnp-org:metadata-1-0/upnp/\"><item id=\"1\" parentID=\"0\" restricted=\"1\">"
                + "<dc:title>" + esc(title == null ? "Akıllı Kumanda" : title) + "</dc:title>"
                + "<upnp:class>" + (image ? "object.item.imageItem.photo" : "object.item.videoItem") + "</upnp:class>"
                + "<res protocolInfo=\"http-get:*:" + (mime == null ? "*" : mime) + ":DLNA.ORG_OP=01;DLNA.ORG_FLAGS=01700000000000000000000000000000\">"
                + esc(url) + "</res></item></DIDL-Lite>";
        try { soap(ctl, "Stop", "<InstanceID>0</InstanceID>"); } catch (Exception ignored) { }
        soap(ctl, "SetAVTransportURI", "<InstanceID>0</InstanceID><CurrentURI>" + esc(url) + "</CurrentURI><CurrentURIMetaData>" + esc(didl) + "</CurrentURIMetaData>");
        try {
            soap(ctl, "Play", "<InstanceID>0</InstanceID><Speed>1</Speed>");
        } catch (Exception e) {
            if (!image) throw e; // bazı TV'ler fotoğrafı Play olmadan zaten gösterir
        }
    }

    static void stop(String ctl) throws Exception { soap(ctl, "Stop", "<InstanceID>0</InstanceID>"); }
}
