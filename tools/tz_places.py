"""Build src/assets/tz-places.json: IANA time zone -> [lat, lon, city], rounded.

    python3 tools/tz_places.py

Used to place the weather at the user's time-zone city without asking for
their location. Source: the tz database's zone.tab / zone1970.tab (public domain).
"""
import json
import os


def coord(s):
    """'+3352+15113' or '-334552+1511300' -> (lat, lon)."""
    for i in range(1, len(s)):
        if s[i] in "+-":
            a, b = s[:i], s[i:]
            break

    def conv(v, deg_digits):
        sign = -1 if v[0] == "-" else 1
        v = v[1:]
        d, rest = int(v[:deg_digits]), v[deg_digits:]
        m = int(rest[:2])
        sec = int(rest[2:4]) if len(rest) >= 4 else 0
        return sign * (d + m / 60 + sec / 3600)

    return conv(a, 2), conv(b, 3)


def main():
    places = {}
    for name in ("zone.tab", "zone1970.tab"):
        path = os.path.join("/usr/share/zoneinfo", name)
        for line in open(path, encoding="utf-8"):
            if line.startswith("#") or not line.strip():
                continue
            parts = line.rstrip("\n").split("\t")
            lat, lon = coord(parts[1])
            zone = parts[2]
            city = zone.split("/")[-1].replace("_", " ")
            places[zone] = [round(lat, 1), round(lon, 1), city]
    # common legacy names browsers still report
    aliases = {"Asia/Calcutta": "Asia/Kolkata", "Asia/Saigon": "Asia/Ho_Chi_Minh", "Asia/Katmandu": "Asia/Kathmandu",
               "Australia/ACT": "Australia/Sydney", "Australia/NSW": "Australia/Sydney", "Australia/Canberra": "Australia/Sydney",
               "US/Eastern": "America/New_York", "US/Central": "America/Chicago", "US/Mountain": "America/Denver",
               "US/Pacific": "America/Los_Angeles", "Europe/Kiev": "Europe/Kyiv"}
    for a, z in aliases.items():
        if z in places:
            places[a] = places[z]
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    with open(os.path.join(root, "src", "assets", "tz-places.json"), "w") as fh:
        json.dump(places, fh, separators=(",", ":"), sort_keys=True)
    print(len(places), "zones;", "Australia/Sydney ->", places.get("Australia/Sydney"))


if __name__ == "__main__":
    main()
