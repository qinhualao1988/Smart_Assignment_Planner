from flask import (
   Flask,
   jsonify,
   request,   # flask: read request from frond-end
   send_from_directory
)
from icalendar import Calendar
from datetime import datetime
import requests
from urllib.parse import urljoin, urlsplit

app = Flask(__name__, static_folder=None)

PUBLIC_FILES = {
    "html/calendarInfoInput.html",
    "html/dashboard.html",
    "planner.css",
    "css/navigation.css",
    "js/navigation.js",
    "js/calendarInfoInput.js",
    "js/plannerScript.js",
    "Assignment.html",
    "Assignment.css",
    "Assignment.js",
}


@app.get("/")
def index():
    return send_from_directory(app.root_path, "html/calendarInfoInput.html")


@app.get("/<path:filename>")
def page_asset(filename):
    if filename not in PUBLIC_FILES:
        return jsonify({"error": "Not found"}), 404
    return send_from_directory(app.root_path, filename)

# helper for parsing ics info for both url import and ics file import
def parse_calendar_events(ics_content):
    cal = Calendar.from_ical(ics_content)    # convert original content to ics object
    events = []

    import_id = int(datetime.now().timestamp() * 1000)

    '''
    * analyze ics content based on a example from a ics file
    * convert key names based on dashboard page
    '''
    for component in cal.walk("VEVENT"):
        # mark start and end in each component(event)
        start = component.decoded("DTSTART", None)

        # dashboard needs a date to display the event
        if start is None:
            continue

        if isinstance(start, datetime):
            event_time = start.strftime("%H:%M")
        else:
            event_time = ""

        # turn ics format into json format
        event = {
            "id": import_id + len(events),
            "sourceId": str(component.get("UID", "")),
            "title": str(component.get("SUMMARY", "")),
            "date": start.strftime("%Y-%m-%d"),
            "time": event_time,
            "category": "assignment"    # hardcode category for now
        }

        events.append(event)

    return events


@app.post("/api/calendar")    # receive request from frontend(fetch("/api/calendar")...)
def calendar():
    data = request.get_json(silent=True)    # read json requests

    # url validation
    if isinstance(data, dict):
        url = data.get("url")
    else:
        url = None

    if not isinstance(url, str):
        return jsonify({"error": "Please provide a calendar URL."}), 400
    url = url.strip()

    if not url:
        return jsonify({"error": "Calendar URL cannot be empty."})

    allowed_calendar_hosts = {
        "winona.learn.minnstate.edu", 
    }

    def is_allowed_calendar_url(candidate):
        if "\\" in candidate or any(char.isspace() for char in candidate):
            return False

        try:
            parsed = urlsplit(candidate)
            return (
                parsed.scheme == "https"
                and parsed.hostname in allowed_calendar_hosts
                and parsed.username is None
                and parsed.password is None
                and parsed.port in (None, 443)
            )
        except ValueError:
            return False

    for redirect_count in range(4):
        if not is_allowed_calendar_url(url):
            return jsonify({
                "error": "Use an HTTPS calendar URL from an approved provider."
            }), 400

        try:
            response = requests.get(url, timeout=20, allow_redirects=False)
            response.raise_for_status()
        except requests.RequestException:
            return jsonify({"error": "Could not retrieve the calendar."}), 502

        if response.status_code not in (301, 302, 303, 307, 308):
            break

        location = response.headers.get("Location")
        if not location or redirect_count == 3:
            return jsonify({"error": "Invalid or excessive calendar redirects."}), 502

        try:
            url = urljoin(url, location)
        except ValueError:
            return jsonify({"error": "Invalid calendar redirect."}), 502

    # 2. analyze ICS
    try:
        events = parse_calendar_events(response.content)

    # handle exception
    except Exception:
        return jsonify({"error": "The URL did not return a valid ICS calendar. Please try another URL."}), 422

    if not events:
        return jsonify({"error": "No events found. Please provide another calendar URL."}), 422

    # 3. turn ics into json
    return jsonify(events)

# receive .ics file from browser request
@app.post("/api/calendar/upload")
def upload_calendar():
    file = request.files.get("file")

    if file is None:
        return jsonify({"error": "No file received."}), 400
    try:
        events = parse_calendar_events(file.read())

    except Exception:
        return jsonify({
            "error": "Could not parse the ICS file"
        }), 422

    return jsonify(events)


if __name__ == "__main__":
    app.run(port=5000)
