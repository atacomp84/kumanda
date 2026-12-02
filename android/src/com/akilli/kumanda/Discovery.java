package com.akilli.kumanda;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.json.JSONObject;

/** SSDP ile TV keşfi + IP'den marka tahmini. */
final class Discovery {
    private Discovery() {}

    static String classify(String text) {
        String t = text.toLowerCase();
        if (t.contains("roku")) return "roku";
        if (t.contains("webos") || t.contains("lge")) return "lg";
        if (t.contains("samsung")) return "samsung";
        if (t.contains("sony") && t.contains("scalarwebapi")) return "sony";
        return null;
    }

    /** host -> {host,type,name,location} */
    static List<JSONObject> ssdp(int timeoutMs) {
        Map<String, JSONObject> found = new LinkedHashMap<String, JSONObject>();
        DatagramSocket sock = null;
        try {
            sock = new DatagramSocket();
            sock.setSoTimeout(300);
            String[] targets = {"ssdp:all", "roku:ecp", "urn:lge-com:service:webos-second-screen:1",
                    "urn:samsung.com:device:RemoteControlReceiver:1", "urn:schemas-sony-com:service:ScalarWebAPI:1"};
            InetAddress group = InetAddress.getByName("239.255.255.250");
            for (int round = 0; round < 2; round++) {
                for (String st : targets) {
                    byte[] msg = ("M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\nST: " + st + "\r\n\r\n").getBytes(Util.UTF8);
                    sock.send(new DatagramPacket(msg, msg.length, group, 1900));
                }
                Util.sleep(150);
            }
            long end = System.currentTimeMillis() + timeoutMs;
            byte[] buf = new byte[4096];
            while (System.currentTimeMillis() < end) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                try { sock.receive(p); } catch (SocketTimeoutException e) { continue; }
                String text = new String(p.getData(), 0, p.getLength(), Util.UTF8);
                String host = p.getAddress().getHostAddress();
                String location = null;
                for (String line : text.split("\r?\n")) {
                    int i = line.indexOf(':');
                    if (i > 0 && line.substring(0, i).trim().equalsIgnoreCase("location")) location = line.substring(i + 1).trim();
                }
                String type = classify(text);
                JSONObject prev = found.get(host);
                if (prev == null || (Util.s(prev, "type") == null && type != null)) {
                    found.put(host, Util.obj("host", host, "type", type, "location", location));
                }
            }
        } catch (Exception ignored) {
        } finally {
            if (sock != null) sock.close();
        }
        List<JSONObject> out = new ArrayList<JSONObject>();
        for (JSONObject d : found.values()) {
            String loc = Util.s(d, "location");
            if (loc != null) {
                try {
                    String xml = Util.get(loc, 2000).body;
                    String name = Util.between(xml, "<friendlyName>", "</friendlyName>");
                    if (name != null) d.put("name", name.replace("&amp;", "&"));
                    String udn = Util.between(xml, "<UDN>", "</UDN>");
                    if (udn != null) d.put("uuid", udn.trim().replace("uuid:", "").toLowerCase());
                    if (Util.s(d, "type") == null) d.put("type", classify(xml) == null ? JSONObject.NULL : classify(xml));
                } catch (Exception ignored) { }
            }
            if (Util.s(d, "type") != null) out.add(d);
        }
        return out;
    }

    static String detectType(String host) {
        if (Util.portOpen(host, 8060, 1200)) return "roku";
        if (Util.portOpen(host, 8001, 1200) || Util.portOpen(host, 8002, 1200)) return "samsung";
        if (Util.portOpen(host, 3000, 1200) || Util.portOpen(host, 3001, 1200)) return "lg";
        if (Util.portOpen(host, 6466, 1200) || Util.portOpen(host, 6467, 1200)) return "androidtv";
        if (Util.portOpen(host, 1926, 1200) || Util.portOpen(host, 1925, 1200)) return "philips";
        try {
            Util.Resp r = Util.http("POST", "http://" + host + "/sony/system", null,
                    "{\"method\":\"getInterfaceInformation\",\"id\":1,\"params\":[],\"version\":\"1.0\"}", 1500);
            if (r.code == 200) return "sony";
        } catch (Exception ignored) { }
        return null;
    }
}
