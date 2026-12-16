"""Browser test: opens the real site in desktop Chrome, desktop Safari (WebKit), an iPhone, and an Android phone,
and checks every screen the way a visitor uses it.

For each browser it checks: no JavaScript errors, nothing wider than the screen (no sideways scrolling on phones),
every part photo loads, Tekvix answers, a build can be checked and quoted, the game starts, and (when axe-core is
installed) no serious accessibility problems.

Run on GitHub (the Tests check) or locally:
    pip install playwright && python -m playwright install chromium webkit
    npm install axe-core          # optional, for the accessibility scan
    python tests/test_browsers.py
Set BROWSERS=chromium to test one engine. Set PYODIDE_DIR to a local Pyodide copy to work offline."""
import functools
import http.server
import json
import os
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8799
AXE = next((p for p in [os.path.join(ROOT, "node_modules", "axe-core", "axe.min.js"), os.path.join(os.path.dirname(ROOT), "node_modules", "axe-core", "axe.min.js")] if os.path.exists(p)), None)
PYO = os.environ.get("PYODIDE_DIR")
VIEWS = ["home", "tekvix", "picker", "check", "summary", "stores", "services", "game", "admin"]


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=ROOT)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def route_offline(page):
    if not PYO:
        return
    def pyodide(route):
        name = route.request.url.split("/full/")[-1].split("?")[0]
        path = os.path.join(PYO, name)
        if os.path.exists(path):
            ct = {"js": "application/javascript", "wasm": "application/wasm", "zip": "application/zip", "json": "application/json"}.get(name.rsplit(".", 1)[-1], "application/octet-stream")
            route.fulfill(path=path, headers={"content-type": ct, "access-control-allow-origin": "*"})
        else:
            route.fulfill(status=404, body="")
    page.route("https://cdn.jsdelivr.net/pyodide/**", pyodide)
    page.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(body="", headers={"content-type": "text/css"}))
    for host in ["https://en.wikipedia.org/**", "https://api.stackexchange.com/**", "https://learn.microsoft.com/**", "https://upload.wikimedia.org/**"]:
        page.route(host, lambda r: r.fulfill(status=503, body="", headers={"access-control-allow-origin": "*"}))


FAKE_DB = "https://techbyte-test.supabase.co"


def fake_jwt(method):
    """A token shaped like Supabase's, saying how the session signed in (the amr claim the site and database check)."""
    import base64
    b = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
    return b({"alg": "HS256"}) + "." + b({"sub": "owner", "email": "kwinton.mcvay3@gmail.com", "amr": [{"method": method, "timestamp": 1765800000}]}) + ".sig"


PASS_TOKEN, CODE_TOKEN, OWNER_PASSWORD = fake_jwt("password"), fake_jwt("otp"), "a long test password"
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fixtures", "logo.png")


def route_brain(page, calls):
    """A stand-in for the shared database, so the shared brain and the visit counter are tested end to end."""
    page.route("**/shop-config.js*", lambda r: r.fulfill(body='window.TB_SHOPS={amazon:"techbyte-20",newegg:"https://click.linksynergy.com/deeplink?id=TEST&mid=44583&murl={url}",bestbuy:"",microcenter:""};window.TB_ALERT="test-alert-key";', headers={"content-type": "application/javascript"}))
    page.route("**/brain-config.js*", lambda r: r.fulfill(body='window.TB_BRAIN={url:"%s",key:"test-anon-key"};' % FAKE_DB, headers={"content-type": "application/javascript"}))
    def db(route):
        req = route.request
        path = req.url.split("/rest/v1/")[-1].split("/auth/v1/")[-1]
        calls.append((req.method, path.split("?")[0], req.post_data))
        cors = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PUT,OPTIONS"}
        js = dict(cors, **{"content-type": "application/json"})
        authed = (req.headers.get("authorization") or "") == "Bearer " + PASS_TOKEN  # the database only trusts password sign-ins
        if req.method == "OPTIONS":
            route.fulfill(status=204, headers=cors)
        elif "/auth/v1/" in req.url:
            calls.append(("AUTH", req.url, None))
            if path.startswith("verify"):
                route.fulfill(status=200, body=json.dumps({"access_token": CODE_TOKEN, "refresh_token": "r", "expires_in": 3600, "user": {"email": "kwinton.mcvay3@gmail.com"}}), headers=js)
            elif path.startswith("token") and "grant_type=password" in req.url:
                body = json.loads(req.post_data or "{}")
                if body.get("email") == "kwinton.mcvay3@gmail.com" and body.get("password") == OWNER_PASSWORD:
                    route.fulfill(status=200, body=json.dumps({"access_token": PASS_TOKEN, "refresh_token": "r2", "expires_in": 3600, "user": {"email": "kwinton.mcvay3@gmail.com"}}), headers=js)
                else:
                    route.fulfill(status=400, body=json.dumps({"error": "invalid_grant", "error_description": "Invalid login credentials"}), headers=js)
            elif path.startswith("user") and req.method == "PUT":
                ok = (req.headers.get("authorization") or "") == "Bearer " + CODE_TOKEN and json.loads(req.post_data or "{}").get("password") == OWNER_PASSWORD
                route.fulfill(status=200 if ok else 401, body=json.dumps({"email": "kwinton.mcvay3@gmail.com"}), headers=js)
            elif path.startswith("user"):
                route.fulfill(status=200, body=json.dumps({"email": "kwinton.mcvay3@gmail.com"}), headers=js)
            else:
                route.fulfill(status=200, body="{}", headers=js)
        elif path.startswith("requests") and req.method == "GET":
            if authed:
                route.fulfill(status=200, body=json.dumps([{"created_at": "2026-12-09T18:30:00Z", "offer": "build_plan", "name": "Jordan Lee", "email": "jordan@example.com", "phone": None, "budget": 1200, "use_case": "gaming", "shop": None, "city": None, "notes": "Needs Wi-Fi"}]), headers=js)
            else:
                route.fulfill(status=401, body=json.dumps({"code": "42501", "message": "permission denied"}), headers=js)
        elif path.startswith(("visits_daily", "events_daily")) and not authed:
            route.fulfill(status=401, body=json.dumps({"code": "42501", "message": "permission denied"}), headers=js)
        elif path.startswith("events_daily"):
            route.fulfill(status=200, body=json.dumps([{"day": "2026-12-09", "kind": "build_planned", "n": 31}, {"day": "2026-12-09", "kind": "quote_saved", "n": 4}]), headers=js)
        elif req.method == "POST":
            route.fulfill(status=201, body="", headers=cors)
        elif path.startswith("shared_wordings"):
            route.fulfill(status=200, body=json.dumps([{"text": "hook me up with a solid gaming setup", "intent": "build"}]), headers=dict(cors, **{"content-type": "application/json"}))
        else:
            route.fulfill(status=200, body=json.dumps([{"day": "2026-12-09", "page": "home", "views": 12}, {"day": "2026-12-09", "page": "tekvix", "views": 5}, {"day": "2026-12-08", "page": "home", "views": 7}]), headers=dict(cors, **{"content-type": "application/json"}))
    page.route(FAKE_DB + "/**", db)
    def alert(route):
        calls.append(("ALERT", route.request.url, route.request.post_data))
        route.fulfill(status=200, body='{"success":"true"}', headers={"content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "*"})
    page.route("https://formsubmit.co/**", alert)


def scan(page, sel):
    """Read a QR code on the page with OpenCV's QR reader. None when OpenCV is not installed here."""
    try:
        import cv2
        import numpy as np
    except ImportError:
        return None
    el = page.locator(sel).first
    if el.count() == 0:
        return "(no code on the page)"
    el.scroll_into_view_if_needed()
    png = el.screenshot()
    img = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_COLOR)
    img = cv2.copyMakeBorder(img, 40, 40, 40, 40, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    text, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
    return text or "(unreadable code)"


def run(p, engine, device, fails):
    label = "{} {}".format(engine, device or "desktop")
    browser = getattr(p, engine).launch()
    ctx = browser.new_context(**(p.devices[device] if device else {"viewport": {"width": 1366, "height": 900}}))
    page = ctx.new_page()
    page.set_default_timeout(30000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" and "503" not in m.text and "Failed to load resource" not in m.text else None)
    route_offline(page)
    calls = []
    route_brain(page, calls)
    page.on("dialog", lambda d: d.accept())
    def step(msg):
        if os.environ.get("VERBOSE"):
            print("  ", label, msg, flush=True)
    def fail(msg):
        fails.append("{}: {}".format(label, msg))
    base = "http://127.0.0.1:{}/index.html".format(PORT)
    page.goto(base + "#tekvix")
    page.wait_for_load_state("load")
    page.wait_for_timeout(300)
    if not page.is_visible("#view-tekvix"):
        fail("#tekvix link did not open Tekvix")
    page.goto(base + "#home")
    page.wait_for_load_state("load")
    step("loaded")
    # every screen: renders, fits the screen width, photos load
    for v in VIEWS:
        page.evaluate("location.hash='{}'".format(v))
        page.wait_for_timeout(350)
        step("screen " + v)
        if not page.is_visible("#view-" + v):
            fail("screen {} did not show".format(v))
        over = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        if over > 1:
            wide = page.evaluate("""[...document.querySelectorAll('#view-%s *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>window.innerWidth+1&&r.width>0&&getComputedStyle(e).position!=='fixed'}).slice(0,3).map(e=>e.tagName+'.'+e.className+'#'+e.id)""" % v)
            fail("screen {} is {}px wider than the screen: {}".format(v, over, wide))
        # lazy photos below the screen only load when scrolled to, so ask for them now, and never wait forever
        broken = page.evaluate("""Promise.all([...document.querySelectorAll('#view-%s img')].filter(i=>i.offsetParent).map(i=>{i.loading='eager';
            return i.complete&&i.naturalWidth?i:new Promise(r=>{i.addEventListener('load',()=>r(i));i.addEventListener('error',()=>r(i));setTimeout(()=>r(i),8000);});}))
            .then(a=>a.filter(i=>!i.naturalWidth).map(i=>i.src))""" % v)
        if broken:
            fail("screen {} has photos that did not load: {}".format(v, broken[:3]))
        if AXE:
            page.add_script_tag(path=AXE)
            # let fade-ins finish first, so the scan never measures text that is still half transparent
            page.evaluate("Promise.race([Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>null))), new Promise(r=>setTimeout(r,2500))])")
            page.wait_for_timeout(150)
            res = page.evaluate("""axe.run('#view-%s',{runOnly:{type:'tag',values:['wcag2a','wcag2aa']}}).then(r=>r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id+' ('+v.nodes.length+')'))""" % v)
            if res:
                fail("accessibility problems on {}: {}".format(v, res))
    # Tekvix answers
    page.evaluate("location.hash='tekvix'")
    page.fill("#q", "build me a $500 pc for school")
    page.click("#send")
    page.wait_for_function("document.querySelector('#statusText').textContent==='Online' && !document.querySelector('#log .typing') && !document.querySelector('#send').disabled", timeout=120000)
    reply = page.locator("#log .msg.bot").last.text_content()
    if "Processor" not in reply:
        fail("Tekvix did not plan a build: " + reply[:120])
    for q, want in [("make it cheaper", ""), ("what is pcie", "PCIe"), ("is a 650w psu enough for an rtx 5080", "850")]:
        page.fill("#q", q)
        page.click("#send")
        page.wait_for_timeout(250)
        page.wait_for_function("!document.querySelector('#log .typing') && !document.querySelector('#send').disabled", timeout=60000)
        r = page.locator("#log .msg.bot").last.text_content()
        if want and want not in r:
            fail("Tekvix answer to {!r} is missing {!r}: {}".format(q, want, r[:120]))
    # quote: enabled for a clean build, export buttons work
    page.evaluate("location.hash='summary'")
    page.wait_for_timeout(400)
    if page.evaluate("['qPrint','qCsv','qLink','smCopy'].some(i=>document.getElementById(i).disabled)"):
        fail("quote buttons disabled for a build with no problems")
    # scan codes: read them with a real QR reader, the way a phone camera would
    ids = page.evaluate("window.TB && TB.state ? TB.state.current.ids.join(',') : ''") or ""
    base = page.evaluate("location.origin + location.pathname")
    got = scan(page, "#quoteQr .qr")
    if got is not None and (not got.startswith(base + "#q=") or (ids and got != base + "#q=" + ids)):
        fail("the quote's scan code opens {!r}, not this build".format(got))
    got = scan(page, "#siteQr")
    if got is not None and got != base:
        fail("the footer scan code opens {!r}, not the site".format(got))
    page.click("#siteQrBtn")
    page.wait_for_timeout(300)
    if not page.evaluate("document.getElementById('qrBig').open"):
        fail("tapping the footer scan code did not show the large code")
    got = scan(page, "#qrBigCode")
    if got is not None and got != base:
        fail("the large scan code opens {!r}, not the site".format(got))
    page.click("#qrBigClose")
    page.wait_for_timeout(200)
    # saved quotes: save, survive a reload, reopen, then delete
    page.fill("#qCust input[name=name]", "Bright Smile Dental")
    page.click("#qSave")
    page.wait_for_timeout(300)
    if page.locator("#savedList li:has([data-open])").count() != 1:
        fail("saving a quote did not add it to Saved quotes")
    page.set_input_files("#logoFile", LOGO)
    page.wait_for_timeout(800)
    if page.locator("#smBody .q-logo").count() != 1:
        fail("the uploaded logo does not show on the quote")
    page.reload()
    page.evaluate("location.hash='summary'")
    page.wait_for_timeout(500)
    if "Bright Smile Dental" not in page.locator("#savedList").text_content():
        fail("the saved quote was lost after reloading the page")
    if page.locator("#logoBox img").count() != 1:
        fail("the logo was lost after reloading the page")
    page.locator("#savedList [data-open]").first.click()
    page.wait_for_timeout(400)
    if page.locator("#smBody .q-logo").count() != 1:
        fail("the logo does not show on a reopened quote")
    if "Saved quote TB-" not in page.locator("#smBody").text_content():
        fail("opening a saved quote did not show it as saved")
    # prices change after saving: the saved quote keeps its total until Re-price
    before = page.locator("#smBody .q-sum .grand").last.text_content()
    page.evaluate("(()=>{const id=window.TBApp?null:null; const P=window.TB.P; const k=Object.keys(P).find(k=>P[k].cat==='cpu'&&document.querySelector('#smBody').textContent.includes(P[k].name)); P[k].price+=10; location.hash='home'; location.hash='summary';})()")
    page.wait_for_timeout(500)
    if page.locator("#smBody .q-sum .grand").last.text_content() != before:
        fail("a saved quote changed its total when prices changed")
    if page.locator("#qReprice").count() != 1:
        fail("a saved quote did not offer Re-price after prices changed")
    else:
        page.click("#qReprice")
        page.wait_for_timeout(300)
        if page.locator("#smBody .q-sum .grand").last.text_content() == before:
            fail("Re-price did not update the total")
    page.select_option("#savedList select", "Sent")
    page.locator("#savedList [data-del]").first.click()
    page.wait_for_timeout(300)
    if page.locator("#savedList li:has([data-open])").count() != 0:
        fail("deleting a saved quote did not remove it")
    # visit counter and shared brain talk to the database the way the setup script allows
    if not any(m == "POST" and pth == "events" and body and json.loads(body) == {"kind": "build_planned"} for m, pth, body in calls):
        fail("a build planned by Tekvix was not counted (or sent more than its kind)")
    if page.locator("a[href='#stats'], a[href='#admin']").count():
        fail("the site links to the private stats")
    # Services: order a build plan; the request goes to the database with only the fields the form shows
    page.evaluate("location.hash='services'")
    page.wait_for_timeout(400)
    if not page.locator("#view-services").is_visible() or "$35" not in page.locator("#view-services").text_content():
        fail("the Services page did not open with its prices")
    page.click("[data-offer=build_plan]")
    page.wait_for_timeout(300)
    page.fill("#orName", "Jordan Lee")
    page.fill("#orEmail", "not-an-email")
    page.click("#orGo")
    page.wait_for_timeout(200)
    if "email" not in page.locator("#orErr").text_content().lower():
        fail("a bad email on the order form was not caught")
    page.fill("#orEmail", "jordan@example.com")
    page.fill("#orBudget", "1200")
    page.fill("#orUse", "gaming")
    page.click("#orGo")
    page.wait_for_timeout(700)
    sent = [json.loads(b) for m, pth, b in calls if m == "POST" and pth == "requests" and b]
    if not sent or sent[-1].get("offer") != "build_plan" or sent[-1].get("budget") != 1200 or sent[-1].get("email") != "jordan@example.com" or set(sent[-1]) - {"offer", "name", "email", "phone", "budget", "use_case", "notes"}:
        fail("the build plan request was not sent correctly: " + repr(sent[-1:]))
    alerts = [json.loads(b) for m, u, b in calls if m == "ALERT" and u.endswith("/ajax/test-alert-key") and b]
    if not alerts or alerts[-1].get("Email") != "jordan@example.com" or "Build plan" not in alerts[-1].get("_subject", ""):
        fail("no email alert was sent for the new request: " + repr(alerts[-1:]))
    if not page.locator("#orDone").is_visible() or "request is in" not in page.locator("#orDone").text_content():
        fail("no confirmation after sending a request")
    page.click("[data-offer=shop_pilot]")
    page.wait_for_timeout(300)
    if not page.locator("#orShop").is_visible() or page.locator("#orBudget").is_visible():
        fail("the shop pilot form did not switch to shop fields")
    # the admin page: a visitor only sees the sign-in, which asks for the email AND the password
    page.evaluate("localStorage.removeItem('tb_admin'); location.hash='stats'")
    page.wait_for_timeout(600)
    if page.evaluate("location.hash") != "#admin" or not page.locator("#adEmail").is_visible() or not page.locator("#adPass").is_visible() or "24" in page.locator("#adBody").text_content():
        fail("the admin page did not open on the email and password sign-in")
    page.fill("#adEmail", "kwinton.mcvay3@gmail.com")
    page.fill("#adPass", "wrong password")
    page.click("#adGo")
    page.wait_for_timeout(500)
    if "Wrong email or password" not in page.locator("#adErr").text_content() or "Jordan" in page.locator("#adBody").text_content():
        fail("a wrong password was not refused")
    # first time / forgot: the emailed code only lets the owner choose a password, never see the numbers
    page.click("#adReset")
    page.wait_for_timeout(300)
    page.click("#adGo")
    page.wait_for_timeout(400)
    otp = [u for m, u, _ in calls if m == "AUTH" and "/auth/v1/otp" in u]
    want = page.evaluate("location.origin + location.pathname")
    if not otp or "redirect_to=" not in otp[-1] or __import__("urllib.parse").parse.unquote(otp[-1].split("redirect_to=")[1].split("&")[0]) != want:
        fail("the reset email would not link back to the TechByte page: " + (otp[-1] if otp else "no request"))
    page.fill("#adCode", "123456")
    page.click("#adGo")
    page.wait_for_timeout(700)
    if not page.locator("#adNew").is_visible() or "Jordan" in page.locator("#adBody").text_content():
        fail("after the emailed code, the admin page did not ask for a new password (or showed private data)")
    page.fill("#adNew", "short")
    page.fill("#adNew2", "short")
    page.click("#adGo")
    page.wait_for_timeout(300)
    if "12 characters" not in page.locator("#adErr").text_content():
        fail("a too-short password was accepted")
    page.fill("#adNew", OWNER_PASSWORD)
    page.fill("#adNew2", OWNER_PASSWORD)
    page.click("#adGo")
    page.wait_for_timeout(1000)
    body = page.locator("#adBody").text_content()
    if "Jordan Lee" not in body or "jordan@example.com" not in body:
        fail("the admin page did not list the service request after the password was set")
    if "24" not in body or "31" not in body:
        fail("after signing in, the admin page did not show page views (24) and builds planned (31)")
    # sign out, then sign back in with just the email and password
    page.click("#adOut")
    page.wait_for_timeout(300)
    page.fill("#adEmail", "kwinton.mcvay3@gmail.com")
    page.fill("#adPass", OWNER_PASSWORD)
    page.click("#adGo")
    page.wait_for_timeout(900)
    if "31" not in page.locator("#adBody").text_content():
        fail("signing in with the email and password did not open the admin page")
    # the emailed link lands with a code-only session: it must ask for a password, not show the numbers
    page.evaluate("localStorage.removeItem('tb_admin')")
    page.goto(base + "#access_token=" + CODE_TOKEN + "&refresh_token=r&expires_in=3600&token_type=bearer&type=magiclink")
    page.wait_for_timeout(1200)
    if page.evaluate("location.hash") != "#admin" or not page.locator("#adNew").is_visible() or "Jordan" in page.locator("#adBody").text_content():
        fail("the emailed link did not lead to choosing a password")
    page.click("#adOut")
    page.wait_for_timeout(300)
    if not page.locator("#adEmail").is_visible():
        fail("Sign out did not return to the sign-in form")
    if not any(m == "POST" and pth == "visits" for m, pth, _ in calls):
        fail("page views were not counted")
    if any(m == "POST" and pth == "visits" and body and set(json.loads(body)) != {"page"} for m, pth, body in calls):
        fail("the visit counter sent more than the page name")
    if not any(m == "GET" and pth == "shared_wordings" for m, pth, _ in calls):
        fail("Tekvix did not load the shared brain")
    # affiliate links: Amazon gets the tag, Newegg goes through the network link, others stay plain, and the note shows
    page.evaluate("location.hash='picker'")
    page.wait_for_timeout(300)
    page.click("#pkSample")
    page.evaluate("location.hash='stores'")
    page.wait_for_timeout(400)
    links = page.evaluate("[...document.querySelectorAll('.buy-links a')].map(a=>[a.textContent,a.href,a.rel])")
    if not links:
        fail("Where to buy has no store links for the current build")
    for name, href, rel in links:
        if name == "Amazon" and ("tag=techbyte-20" not in href or "sponsored" not in rel):
            fail("Amazon link is missing the affiliate tag: " + href)
        if name == "Newegg" and not href.startswith("https://click.linksynergy.com/deeplink?id=TEST&mid=44583&murl=https%3A%2F%2Fwww.newegg.com"):
            fail("Newegg link did not go through the affiliate network: " + href)
        if name in ("Best Buy", "Micro Center") and ("sponsored" in rel or "linksynergy" in href):
            fail(name + " link should stay plain when no ID is set")
    if page.locator("#affNote").count() == 0 or "Amazon Associate" not in page.locator("#affNote").inner_text():
        fail("affiliate disclosure is missing on Where to buy")
    # game starts and cards move
    page.evaluate("location.hash='game'")
    page.wait_for_timeout(300)
    # How-to-play tour: opens, steps through all 5 screens, every picture fits, and the last button starts the game
    page.click("#gHow")
    if page.locator("#gTut").is_hidden():
        fail("How to play did not open")
    for i in range(5):
        if page.locator("#gTutCount").inner_text() != f"Step {i + 1} of 5":
            fail(f"tour shows the wrong step at {i + 1}")
        if page.evaluate("document.querySelector('#gTut').scrollWidth > document.querySelector('#gTut').clientWidth + 1"):
            fail(f"tour step {i + 1} is wider than the screen")
        if i < 4:
            page.click("#gTutNext")
    if page.locator("#gTutNext").inner_text() != "Start shift":
        fail("last tour step should offer Start shift")
    page.click("#gTutBack")
    page.click("#gTutSkip")
    if page.locator("#gStart").is_hidden() or page.locator("#gTut").is_visible():
        fail("skipping the tour did not return to the start screen")
    page.click("#gBegin")
    page.wait_for_timeout(2500)
    if page.locator("#gBelt .bcard").count() == 0:
        fail("game belt has no parts after starting")
    # every belt card whose photo has loaded shows the photo, even if the card appeared before the photo finished
    page.wait_for_timeout(3000)
    stuck = page.evaluate("""(()=>{const pre=window.BuildRush._pre; return [...document.querySelectorAll('#gBelt .bcard')]
        .filter(c=>pre[c.dataset.id]&&pre[c.dataset.id].ready&&c.querySelector('.bphoto.icon')).map(c=>c.dataset.id)})()""")
    if stuck:
        fail("belt cards kept the placeholder icon after their photo loaded: " + ", ".join(stuck[:5]))
    # a tapped card animates where it is; it must not jump to the left end of the belt (a real glitch: the tap animation
    # used to replace the card's position), and no decoy appears twice on the belt at once
    moved = page.evaluate("""(async()=>{const BR=window.BuildRush; const st=BR._state; const want=st.steps[st.step].id;
        let c=BR._cards().find(x=>x.id===want); for(let i=0;i<40&&!c;i++){ BR._spawnNow(); c=BR._cards().find(x=>x.id===want); }
        if(!c) return "no card"; c.x=420; c.el.style.translate="420px 0"; await new Promise(r=>requestAnimationFrame(r));
        const before=c.el.getBoundingClientRect().left; BR._pick(want); await new Promise(r=>setTimeout(r,90));
        const after=c.el.getBoundingClientRect().left; return Math.abs(after-before);})()""")
    if moved == "no card" or moved > 60:
        fail("a tapped belt card jumped across the belt (moved %spx)" % moved)
    dupes = page.evaluate("(()=>{const ids=window.BuildRush._cards().map(c=>c.id); return ids.length-new Set(ids).size})()")
    if dupes:
        fail("the same part is on the belt twice at once")
    # customers come in a random order: a new game never opens with the same customer as the last one
    firsts = []
    for _ in range(4):
        firsts.append(page.evaluate("(()=>{window.BuildRush._begin(); return document.getElementById('gName').textContent})()"))
        page.wait_for_timeout(150)
    if any(a == b for a, b in zip(firsts, firsts[1:])):
        fail("a new game opened with the same customer as the last game: " + ", ".join(firsts))
    if errors:
        fail("JavaScript errors: " + "; ".join(errors[:5]))
    browser.close()
    print("checked", label)


def main():
    httpd = serve()
    fails = []
    engines = os.environ.get("BROWSERS", "chromium,webkit").split(",")
    plan = [("chromium", None), ("chromium", "Pixel 7"), ("webkit", None), ("webkit", "iPhone 13")]
    if os.environ.get("DEVICES"):
        plan = [x for x in plan if (x[1] or "desktop") in os.environ["DEVICES"].split(",")]
    with sync_playwright() as p:
        for engine, device in plan:
            if engine in engines:
                try:
                    run(p, engine, device, fails)
                except Exception as e:
                    fails.append("{} {}: crashed: {}".format(engine, device or "desktop", str(e).splitlines()[0][:200]))
    httpd.shutdown()
    print("accessibility scan:", "on" if AXE else "off (npm install axe-core to turn it on)")
    for f in fails:
        print("FAIL", f)
    print("browser problems:", len(fails))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
