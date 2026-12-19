#!/usr/bin/env python3
"""국산차 신차 가격표 목록(차프라이스)에 가격 적용일(다나와 자동차)을 붙여 data/price_index.json을 만든다.

  python scripts/build_price_index.py                 전체 수집
  python scripts/build_price_index.py --only 그랜저,쏘렌토   일부 모델만 (결과는 --out 으로 따로 저장)
  python scripts/build_price_index.py --map-only       data/model_map.json 만 새로 맞춰 본다

표준 라이브러리만 쓴다. 이미지 파일은 받지 않고 제목·날짜·링크·이미지 주소만 모은다.
이미지 주소(data/price_images.json)는 새로 올라온 글만 읽어서 덧붙인다.
"""
import argparse, calendar, html, http.client, json, re, sys, threading, time, urllib.error, urllib.parse, urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAP_FILE, OUT_FILE = ROOT / "data/model_map.json", ROOT / "data/price_index.json"
IMG_FILE = ROOT / "data/price_images.json"
UA = "price-index-bot/1.0"
# 차프라이스는 1.5초, 다나와는 robots.txt의 Crawl-delay(10초)를 지킨다
DELAY = {"chaprice.co.kr": 1.5, "auto.danawa.com": 10.0}
MAKERS = [("hyundai", "현대", 303), ("kia", "기아", 307), ("genesis", "제네시스", 304),
          ("ssangyong", "KG모빌리티", 326), ("renault", "르노코리아", 321), ("gm", "쉐보레", 312)]
FIRST_YEAR = 2022          # 이 연형부터 싣는다
FIRST_LIST = 201901        # 재고에 있는 먼저 나온 차를 위해 글 목록은 이 달부터 모은다
FIRST_POST = 202101        # 2022년형 가격표는 2021년에 올라온 글도 있다
KST = timezone(timedelta(hours=9))
CHA, DNW = "https://chaprice.co.kr/bbs/board.php", "https://auto.danawa.com/auto"

_last, _lock = {}, {h: threading.Lock() for h in DELAY}
failures = []
CACHE = None                # --cache 폴더: 개발할 때 같은 쪽을 다시 받지 않는다


def log(*a):
    print(*a, flush=True)


def get(url):
    f = CACHE and CACHE / (re.sub(r"\W+", "_", urllib.parse.unquote(url))[-150:] + ".html")
    if f and f.exists():
        return f.read_text("utf-8")
    body = fetch(url)
    if f:
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(body, "utf-8")
    return body


def fetch(url):
    host = urllib.parse.urlsplit(url).hostname
    for attempt in range(3):                       # 처음 1번 + 재시도 2번
        with _lock[host]:
            time.sleep(max(0, _last.get(host, 0) + DELAY[host] - time.time()))
            _last[host] = time.time()
            try:
                req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ko-KR,ko"})
                with urllib.request.urlopen(req, timeout=30) as r:
                    return r.read().decode("utf-8", "ignore")
            except (urllib.error.URLError, http.client.HTTPException, TimeoutError, ConnectionError) as e:
                err = e
        if getattr(err, "code", None) in (401, 403, 404):
            break                                  # 막혔거나 없는 주소는 다시 두드리지 않는다
    raise RuntimeError(f"{err} {url}")


def text(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


# ---------- 차프라이스 ----------
def cha_models():
    """메인 메뉴의 (게시판, 모델명) 목록"""
    h, out = get("https://chaprice.co.kr/"), {}
    for t, s in re.findall(r'bo_table=(\w+)&(?:amp;)?sca=([^"&#\']+)', h):
        s = urllib.parse.unquote(html.unescape(s))
        if s != "전체" and s not in out.setdefault(t, []):
            out[t].append(s)
    return out


def cha_posts(table, sca):
    posts, seen = [], set()
    for page in range(1, 12):
        h = get(f"{CHA}?bo_table={table}&sca={urllib.parse.quote(sca)}&page={page}")
        body, fresh, old = h[h.find("<tbody>"):h.find("</tbody>")], 0, 0
        for tr in re.split(r"<tr\b", body)[1:]:
            m = re.search(r'href="[^"]*wr_id=(\d+)[^"]*"[^>]*class="link-body-emphasis"[^>]*>(.*?)</a>', tr, re.S)
            if not m or int(m[1]) in seen:
                continue
            seen.add(int(m[1])); fresh += 1
            title = text(m[2])
            ym = re.search(r"(20\d\d)\s*년\s*(\d{1,2})\s*월", title)
            days = re.findall(r">\s*(?:(\d\d)-)?(\d\d)-(\d\d)\s*<", tr)
            if not ym and re.search(r"20[2-9]\d\s*년형", title) and days:
                # 제목에 연월이 빠진 글: 글 아래 이전글·다음글의 날짜(YY.MM.DD)로 연도를 알아낸다
                near = re.findall(r"\b(2\d)\.(\d\d)\.\d\d\b", text(get(f"{CHA}?bo_table={table}&wr_id={m[1]}")))
                near = [n for n in near if abs(int(n[1]) - int(days[-1][1])) <= 1]
                if near:
                    title = f"20{near[0][0]}년 {int(days[-1][1])}월 {title}"
                    ym = re.match(r"(20\d\d)년 (\d+)월", title)
            if not ym:
                log(f"  [제목에 연월 없음] {sca} #{m[1]} {title}")
                continue
            y, mo = int(ym[1]), int(ym[2])
            if y * 100 + mo < FIRST_LIST:
                old += 1
                continue
            rest = title[ym.end():]
            my = re.search(r"(20\d\d)\s*년형", rest) or re.search(r"\((20\d\d)\s", rest)
            # 목록의 날짜가 제목의 달과 같을 때만 게시일로 믿는다
            day = int(days[-1][2]) if days and int(days[-1][1]) == mo else 0
            posts.append({"id": int(m[1]), "key": f"{table}/{m[1]}", "title": re.sub(r"\s*신차가격표", "", title), "y": y, "m": mo, "d": day,
                          "my": int(my[1]) if my else 0, "url": f"{CHA}?bo_table={table}&wr_id={m[1]}"})
        if not fresh or old:
            break
    return posts


def cha_images(url):
    """글 본문의 가격표 이미지 주소 (https://chaprice.co.kr/data/ 다음 부분). 줄인 그림은 원본 주소로 바꾼다"""
    out = []
    for u in re.findall(r'<img[^>]+src="([^"]+)"', get(url)):
        m = re.search(r"/data/((?:file|editor)/[^?#]+)$", html.unescape(u))
        f = m and re.sub(r"/thumb-([^/]+?)_\d+x\d+(\.\w+)$", r"/\1\2", m[1])
        if f and f not in out:
            out.append(f)
    return out


def collect_images(posts):
    """{"게시판/글번호": [이미지 주소]}. 이미 아는 글은 다시 읽지 않는다"""
    known = json.loads(IMG_FILE.read_text("utf-8")) if IMG_FILE.exists() else {}
    todo = [p for p in posts if p["key"] not in known]
    log(f"이미지 주소: 아는 글 {len(known)}개, 새로 읽을 글 {len(todo)}개")
    for n, p in enumerate(todo, 1):
        try:
            got = cha_images(p["url"])
            if got:
                known[p["key"]] = got
            else:
                log(f"  [이미지 없는 글] {p['key']} {p['title']}")
        except RuntimeError as e:
            failures.append(f"차프라이스 이미지 {p['key']}: {e}")
        if n % 50 == 0 or n == len(todo):
            save_images(known)
    return known


def save_images(known):
    IMG_FILE.write_text("{\n" + ",\n".join(json.dumps(k) + ":" + json.dumps(v, ensure_ascii=False, separators=(",", ":"))
                                            for k, v in sorted(known.items())) + "\n}\n", "utf-8", newline="\n")


# ---------- 다나와 ----------
def dnw_brand(brand):
    """브랜드 연표의 세대별 모델 [{id,name,end}] (end=단종 연도, 판매 중이면 9999)"""
    h, out = get(f"{DNW}/brand?Brand={brand}"), {}
    for td in re.split(r"<td\b", h)[1:]:
        links = re.findall(r'href="/auto/model\?Model=(\d+)"[^>]*>(.*?)</a>', td, re.S)
        span = re.search(r"\((\d\d)?~(\d\d)?\)", re.sub(r"<!--.*?-->", "", td))
        if not span:
            continue
        end = (2000 if int(span[2]) < 70 else 1900) + int(span[2]) if span[2] else 9999
        for i, n in links:
            if text(n):
                out[int(i)] = {"id": int(i), "name": text(n), "end": end}
    return list(out.values())


def dnw_groups(mid):
    """라인업 [{year, lineups:[{id,label,dateStart}]}] 과 세대 이름. 화면에 심어진 자료(RSC)에서 꺼낸다"""
    raw = get(f"{DNW}/item?Model={mid}")
    name = text((re.search(r"<title>(.*?)</title>", raw, re.S) or [0, ""])[1]).split(" 가격")[0]
    s = re.sub(r'\\+"', '"', raw)
    i = s.find('"groups":[')
    if i < 0:
        if name and f"Model={mid}" in raw:
            return name, []                        # 화면은 정상인데 가격이 없다: 아직 안 나온 차
        raise RuntimeError(f"groups 없음 Model={mid}")
    i += len('"groups":'); depth = 0
    for k in range(i, len(s)):
        depth += (s[k] == "[") - (s[k] == "]")
        if depth == 0:
            return name, json.loads(s[i:k + 1])
    raise RuntimeError(f"groups 끝을 못 찾음 Model={mid}")


# ---------- 모델 매핑 ----------
norm = lambda s: re.sub(r"[\s\-·]", "", s).lower()
ALIAS = {"아르카나-XM3": ["아르카나", "xm3"], "포터": ["포터2", "포터"], "QM3": ["qm3"], "캡쳐": ["캡처", "캡쳐"]}
PREFIX = r"^(the new|디 올 뉴|더 올 뉴|올 뉴|더 뉴|더 넥스트|리얼 뉴|뉴|베리 뉴|더|디)\s*"
EV_WORD = r"일렉트릭|일렉트리파이드|electrified|전기차|\bev\b|[가-힣\d]ev\b|evx"


def kind_of(name, sca):
    """파생 구분: '' 기본, 'EV' 전기차, 'N' 고성능 N. 이름 자체가 전기차인 모델(아이오닉·EV3 등)은 기본으로 본다"""
    n = re.sub(r"\([^)]*\)", " ", name).lower()
    if re.search(r"(?<![a-z])n(?![a-z]|\s*-?\s*(라인|line))", n):
        return "N"
    if re.search(r"^(ev\d|아이오닉|볼트|pv\d|gv60|조에|트위지|st1|넥쏘)", norm(sca)):
        return ""
    return "EV" if re.search(EV_WORD, n) else ""


def kinds_of_post(title, sca):
    """'아반떼 / 아반떼 하이브리드 / 아반떼N'처럼 묶은 글은 여러 구분에 걸린다"""
    return {kind_of(p, sca) for p in re.split(r"&|·| 및 |/", re.sub(r"\([^)]*\)", "", title)) if p.strip()}


def ended(groups):
    """라인업이 있는데 모두 2022년형보다 앞이면 True (아직 라인업이 없는 새 차는 False)"""
    return bool(groups) and not any(int((re.match(r"20\d\d", x["year"]) or ["0"])[0]) >= FIRST_YEAR for x in groups)


def drop_old(mp, gens):
    """2022년형 이후 라인업이 하나도 없는 단종 세대는 다음부터 받지 않는다"""
    for e in mp["models"]:
        for d in list(e["danawaModels"]):
            g = gens.get(d["id"])
            if g and ended(g[1]):
                e["danawaModels"].remove(d)
                mp["excluded"].append({**d, "why": f"{FIRST_YEAR}년형 이후 없음"})
    ids = {d["id"] for d in mp["excluded"]}
    mp["check"] = [c for c in mp["check"] if c["id"] not in ids]
    mp["models"] = [e for e in mp["models"] if e["danawaModels"]]


def auto_map(scas, brands):
    """다나와 세대 이름에 들어 있는 가장 긴 차프라이스 모델명으로 묶는다. 남는 글자가 있으면 확인 목록으로"""
    entries, doubt = {}, []
    for table, maker, brand in MAKERS:
        for m in brands[brand]:
            if m["end"] < FIRST_YEAR - 1:
                continue
            bare = re.sub(r"\([^)]*\)", " ", m["name"]).strip()
            hit = sorted(((len(norm(a)), s) for s in scas.get(table, []) for a in ALIAS.get(s, [s])
                          if norm(a) in norm(bare)), reverse=True)
            if not hit:
                continue                           # 다나와에만 있는 모델은 제외
            sca = hit[0][1]
            left, prev = bare.strip(), None
            while left != prev:
                prev, left = left, re.sub(PREFIX, "", left, flags=re.I).strip()
            left = norm(left)
            for a in sorted(ALIAS.get(sca, [sca]), key=len, reverse=True):
                left = left.replace(norm(a), "", 1)
            left = re.sub(r"f/l|hev|phev|ev|일렉트릭|electrified|n$|g90|더마스터|디엣지|하이브리드", "", left)
            kind = kind_of(m["name"], sca)
            e = entries.setdefault((table, sca, kind), {"maker": maker, "board": table, "chapriceSca": sca, "kind": kind,
                                                        "model": sca + {"": "", "EV": " 전기차", "N": " N"}[kind], "danawaModels": []})
            e["danawaModels"].append({"id": m["id"], "name": m["name"]})
            if left:
                doubt.append({"chapriceSca": sca, "id": m["id"], "name": m["name"], "why": f"이름에 '{left}'이(가) 남음"})
    return list(entries.values()), doubt


def load_map(only=None):
    """model_map.json 을 읽고, 다나와에 새로 생긴 세대만 덧붙인다 (사람이 고친 내용은 지우지 않는다)"""
    old = json.loads(MAP_FILE.read_text("utf-8")) if MAP_FILE.exists() else {"models": [], "excluded": [], "check": []}
    scas, brands = cha_models(), {}
    for table, maker, brand in MAKERS:
        if only and old["models"] and not any(e["board"] == table and e["chapriceSca"] in only for e in old["models"]):
            brands[brand] = []
            continue
        try:
            brands[brand] = dnw_brand(brand)
        except RuntimeError as e:
            brands[brand] = []; failures.append(f"다나와 브랜드 {maker}: {e}")
    auto, doubt = auto_map(scas, brands)
    known = {d["id"] for e in old["models"] for d in e["danawaModels"]} | {d["id"] for d in old["excluded"]}
    for e in auto:
        fresh = [d for d in e["danawaModels"] if d["id"] not in known]
        if not fresh:
            continue
        cur = next((o for o in old["models"] if (o["board"], o["chapriceSca"], o["kind"]) == (e["board"], e["chapriceSca"], e["kind"])), None)
        if cur:
            cur["danawaModels"] += fresh
        else:
            old["models"].append({**e, "danawaModels": fresh})
        for d in fresh:
            log(f"  [새 세대] {e['maker']} {e['model']} ← {d['name']} ({d['id']})")
    old["check"] += [d for d in doubt if d["id"] not in known]
    return old


# ---------- 매칭 ----------
SPECIAL = r"택시|장애인|렌터카|교습|어린이|구급"


def track_of_lineup(label):
    return "리무진" if "리무진" in label else "HEV" if re.search(r"하이브리드|HEV|E-?TECH|GTe", label, re.I) else "기본"


def track_of_post(title):
    if re.search(r"&|·| 및 |/", re.sub(r"\([^)]*\)", "", title)):
        return "기본"
    return "리무진" if "리무진" in title else "HEV" if "하이브리드" in re.sub(r"\([^)]*\)", "", title) else "기본"


def build_rows(entry, gens, posts):
    """한 모델의 (적용일, 연형, 트랙) 행을 만들고 글을 붙인다"""
    rows = {}
    for mid, (name, groups) in gens.items():
        for g in groups:
            y = re.match(r"(20\d\d)(\.5)?", g["year"])
            if not y:
                continue
            for ln in g["lineups"]:
                d = re.sub(r"\D", "", ln.get("dateStart") or "")
                if len(d) != 8:
                    continue
                k = (f"{d[:4]}-{d[4:6]}-{d[6:]}", g["year"], track_of_lineup(ln["label"]), mid)
                r = rows.setdefault(k, {"year": g["year"], "my": int(y[1]), "gen": name, "dateStart": k[0], "type": "", "track": k[2],
                                        "chaprice": [], "danawaUrl": f"{DNW}/price?Model={mid}&Lineup={ln['id']}", "lineups": [], "mid": mid})
                r["lineups"].append(ln["label"])
    # 택시·장애인용만 따로 바뀐 날은 뺀다
    R = [r for r in rows.values() if any(not re.search(SPECIAL, l) for l in r["lineups"])]
    # 구분: 그 연형(트랙별)의 첫 적용일이면 출시
    for r in R:
        first = min(x["dateStart"] for x in R if (x["year"], x["track"], x["mid"]) == (r["year"], r["track"], r["mid"]))
        r["type"] = "출시" if r["dateStart"] == first else "가격 변경"

    def find(post, track):
        ym = post["y"] * 100 + post["m"]
        says = re.search(r"출시|사전|공개|20\d\d\s*년형", post["title"])
        # 새 가격표라고 적힌 글은 그 달 말일까지, 아니면 게시일까지 나온 것 중에서 고른다
        last = calendar.monthrange(post["y"], post["m"])[1] if says or not post["d"] else post["d"]
        cut = f"{post['y']}-{post['m']:02d}-{last:02d}"
        C = [r for r in R if r["track"] == track]
        if post["my"] and any(r["my"] == post["my"] and r["dateStart"] <= cut for r in C):
            C = [r for r in C if r["my"] == post["my"]]
        past = sorted((r for r in C if r["dateStart"] <= cut), key=lambda r: (r["dateStart"], r["my"], r["mid"]))
        hit = past[-1] if past else None
        # 사전계약용은 정식 적용일보다 먼저 올라온다: 두 달 안에 나온 첫 적용일로
        if "사전" in post["title"] and not (hit and hit["dateStart"][:7] == cut[:7]):
            nxt = sorted((r for r in C if cut < r["dateStart"] and (int(r["dateStart"][:4]) - post["y"]) * 12 + int(r["dateStart"][5:7]) - post["m"] <= 2),
                         key=lambda r: r["dateStart"])
            hit = nxt[0] if nxt else hit
        return hit

    tracks = {r["track"] for r in R}
    own = {t: [p for p in posts if track_of_post(p["title"]) == t] for t in ("기본", "HEV", "리무진")}
    unmatched = []
    for p in sorted(posts, key=lambda p: (p["y"], p["m"], p["id"])):
        t = track_of_post(p["title"])
        use = t if t in tracks else next((x for x in ("기본", "HEV") if x in tracks), None)
        hits = [find(p, use)] if use else []
        if t == "기본":
            # 하이브리드·리무진 글이 따로 없는 때의 글은 그 트랙 가격도 함께 실은 통합 가격표다
            bare = p["title"]
            for x in ("HEV", "리무진"):
                word = "하이브리드" if x == "HEV" else "리무진"
                alone = any((q["y"], q["m"]) == (p["y"], p["m"]) for q in own[x])
                if x in tracks and x != use and not alone and (word in bare or (x == "HEV" and not own[x])):
                    hits.append(find(p, x))
        hits = [h for h in hits if h]
        if not hits:
            unmatched.append(p)
        for h in hits:
            h["chaprice"].append({"title": p["title"], "url": p["url"]})   # 첫 글이 그 가격표, 뒤의 글은 재게시
    # 같은 날·같은 연형에 글까지 같은 기본/HEV 행은 하나로
    out = []
    for r in sorted(R, key=lambda r: {"기본": 0, "HEV": 1, "리무진": 2}[r["track"]]):
        twin = next((o for o in out if r["track"] == "HEV" and o["track"] == "기본" and not own["HEV"]
                     and (o["dateStart"], o["year"], o["mid"]) == (r["dateStart"], r["year"], r["mid"])), None)
        if twin:
            twin["lineups"] += r["lineups"]
            continue
        out.append(r)
    out = [r for r in out if r["my"] >= FIRST_YEAR]
    out.sort(key=lambda r: (r["dateStart"], r["my"], r["track"] == "기본"), reverse=True)
    for r in out:
        r.pop("my"); r.pop("mid")
    return out, unmatched


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only"); ap.add_argument("--out", type=Path, default=OUT_FILE); ap.add_argument("--map-only", action="store_true")
    ap.add_argument("--cache", type=Path)
    a = ap.parse_args()
    global CACHE
    CACHE = a.cache
    only = set(a.only.split(",")) if a.only else None
    if only and a.out == OUT_FILE:
        sys.exit("--only 는 --out 과 함께 쓰세요 (전체 결과를 덮어쓰지 않기 위해)")
    mp = load_map(only)
    if not only:
        MAP_FILE.parent.mkdir(exist_ok=True)
        MAP_FILE.write_text(json.dumps(mp, ensure_ascii=False, indent=1) + "\n", "utf-8", newline="\n")
    if a.map_only:
        return log(f"매핑 {len(mp['models'])}개 모델, 확인할 것 {len(mp['check'])}개")
    entries = [e for e in mp["models"] if not only or e["chapriceSca"] in only]
    posts, gens = {}, {}

    def cha():
        for b, s in dict.fromkeys((e["board"], e["chapriceSca"]) for e in entries):
            try:
                posts[b, s] = cha_posts(b, s)
            except RuntimeError as e:
                failures.append(f"차프라이스 {s}: {e}")

    def dnw():
        for e in entries:
            for d in sorted(e["danawaModels"], key=lambda d: -d["id"]):      # 최근 세대부터
                if any(g and ended(g[1]) for g in (gens.get(x["id"]) for x in e["danawaModels"] if x["id"] > d["id"])):
                    gens[d["id"]] = ("", [{"year": "0000", "lineups": []}])     # 더 나중 세대가 이미 2022년형 전에 끝났다
                    continue
                try:
                    gens[d["id"]] = dnw_groups(d["id"])
                except (RuntimeError, ValueError) as x:
                    failures.append(f"다나와 {d['name']}({d['id']}): {x}")

    broken = []

    def guard(f):
        try:
            f()
        except Exception as e:                     # 한쪽이 중간에 끊기면 반쪽짜리 결과를 저장하지 않는다
            broken.append(f"{f.__name__}: {type(e).__name__} {e}")

    th = [threading.Thread(target=guard, args=(f,)) for f in (cha, dnw)]
    [t.start() for t in th]; [t.join() for t in th]
    if broken:
        raise RuntimeError("수집이 중간에 끊겨 저장하지 않음 - " + "; ".join(broken))

    empty = [(d["name"], d["id"]) for e in entries for d in e["danawaModels"] if d["id"] in gens and not gens[d["id"]][1]]
    if len(empty) > max(5, len(gens) // 4):
        raise RuntimeError(f"다나와 {len(empty)}개 세대에 가격이 없음 - 화면 구조가 바뀐 것 같아 저장하지 않음")
    for n, i in empty:
        log(f"  [가격 없는 세대] {n}({i}): 다나와에 가격표가 아직 없음")

    if not only:
        drop_old(mp, gens)
        entries = mp["models"]
        MAP_FILE.write_text(json.dumps(mp, ensure_ascii=False, indent=1) + "\n", "utf-8", newline="\n")
    old = json.loads(a.out.read_text("utf-8")) if a.out.exists() else {"models": []}
    oldm = {(m["maker"], m["model"]): m for m in old["models"]}
    models, missed = [], []
    for e in entries:
        key = (e["board"], e["chapriceSca"])
        g = {d["id"]: gens[d["id"]] for d in e["danawaModels"] if d["id"] in gens}
        was = json.dumps(oldm.get((e["maker"], e["model"]), {}))
        lost = any(not v[1] and f"Model={i}&" in was for i, v in g.items())       # 지난번에 있던 가격이 사라졌다
        if lost:
            failures.append(f"다나와 {e['model']}: 지난번에 있던 가격이 안 보임")
        if key not in posts or lost or len(g) < len(e["danawaModels"]):
            # 하나라도 못 받았으면 이 모델은 지난 결과를 그대로 둔다
            if (e["maker"], e["model"]) in oldm:
                models.append(oldm[e["maker"], e["model"]])
            continue                               # 지난 결과도 없으면 이번에는 싣지 않는다 ([실패]로 남는다)
        mine = [p for p in posts.get(key, []) if e["kind"] in kinds_of_post(p["title"], e["chapriceSca"])]
        rows, un = build_rows(e, g, [p for p in mine if p["y"] * 100 + p["m"] >= FIRST_POST])
        missed += [f"{e['model']}: {p['title']}" for p in un]
        if rows:
            models.append({"maker": e["maker"], "model": e["model"], "chapriceSca": e["chapriceSca"],
                           "danawaModels": [d["id"] for d in e["danawaModels"]], "board": e["board"], "rows": rows,
                           # 가격표 글 전체 [글번호, 연월, 트랙, 제목] 새 글 먼저
                           "posts": [[p["id"], p["y"] * 100 + p["m"], track_of_post(p["title"]), p["title"]]
                                     for p in sorted(mine, key=lambda p: (p["y"], p["m"], p["id"]), reverse=True)]})
    seen = {(m["maker"], m["model"], r["dateStart"], r["year"], r["track"]) for m in old["models"] for r in m["rows"]}
    links = {c["url"] for m in old["models"] for r in m["rows"] for c in r["chaprice"]}
    for m in models:
        for r in m["rows"]:
            if (m["maker"], m["model"], r["dateStart"], r["year"], r["track"]) not in seen:
                log(f"  [새 적용일] {m['maker']} {m['model']} {r['year']} {r['dateStart']} {r['track']} {r['type']}")
            for c in r["chaprice"]:
                if c["url"] not in links:
                    log(f"  [새 가격표] {m['model']} {c['title']}")
    if a.out == OUT_FILE:
        collect_images({f"{m['board']}/{p[0]}": {"key": f"{m['board']}/{p[0]}", "title": p[3], "url": f"{CHA}?bo_table={m['board']}&wr_id={p[0]}"}
                        for m in models for p in m.get("posts", [])}.values())
    for x in missed:
        log("  [연결 못 한 글]", x)
    for x in failures:
        log("  [실패]", x)
    changed = models != old["models"]
    if changed or not a.out.exists():
        a.out.parent.mkdir(exist_ok=True)
        a.out.write_text(json.dumps({"updated": datetime.now(KST).strftime("%Y-%m-%d"), "models": models}, ensure_ascii=False, indent=1) + "\n", "utf-8", newline="\n")
    log(f"모델 {len(models)}개, 행 {sum(len(m['rows']) for m in models)}개, 실패 {len(failures)}건, {'바뀜' if changed else '바뀐 것 없음'}")
    if not models or len(failures) > max(5, len(entries) // 3):
        sys.exit(1)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        main()
    except RuntimeError as e:
        sys.exit(f"수집 실패: {e}")
