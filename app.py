import re
import xml.etree.ElementTree as ET
import requests
from flask import Flask, jsonify, render_template

app = Flask(__name__)

# Cache variables to avoid hammering Google's servers and speed up load times
_cache = {
    "data": None,
    "timestamp": 0
}
CACHE_DURATION = 300 # 5 minutes

def parse_release_notes():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        response = requests.get(url, headers=headers, timeout=15)
        response.raise_for_status()
        xml_content = response.content
    except Exception as e:
        return {"error": f"Failed to fetch release notes: {str(e)}"}

    try:
        # Parse XML
        root = ET.fromstring(xml_content)
        namespace = {'atom': 'http://www.w3.org/2005/Atom'}
        
        feed_title = root.find('atom:title', namespace)
        feed_title_text = feed_title.text if feed_title is not None else "BigQuery Release Notes"
        
        entries = []
        for entry_node in root.findall('atom:entry', namespace):
            title_node = entry_node.find('atom:title', namespace)
            date_text = title_node.text if title_node is not None else "Unknown Date"
            
            updated_node = entry_node.find('atom:updated', namespace)
            updated_text = updated_node.text if updated_node is not None else ""
            
            link_node = entry_node.find('atom:link[@rel="alternate"]', namespace)
            if link_node is None:
                link_node = entry_node.find('atom:link', namespace)
            link_href = link_node.attrib.get('href') if link_node is not None else ""
            
            content_node = entry_node.find('atom:content', namespace)
            raw_html = content_node.text if content_node is not None else ""
            
            # Split raw_html by <h3> tags to parse individual release items
            items = []
            parts = re.split(r'<h3>(.*?)</h3>', raw_html)
            if len(parts) > 1:
                # parts[0] is everything before the first <h3> (usually whitespace or empty)
                # Subsequent parts come in pairs: [type, content, type, content, ...]
                for i in range(1, len(parts), 2):
                    item_type = parts[i].strip()
                    item_content = parts[i+1].strip() if i+1 < len(parts) else ""
                    # Clean up leading/trailing newlines or tags from content
                    items.append({
                        "type": item_type,
                        "content": item_content
                    })
            else:
                items.append({
                    "type": "General",
                    "content": raw_html
                })
                
            entries.append({
                "date": date_text,
                "updated": updated_text,
                "link": link_href,
                "items": items
            })
            
        return {
            "feed_title": feed_title_text,
            "entries": entries
        }
    except Exception as e:
        return {"error": f"Failed to parse XML: {str(e)}"}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    import time
    from flask import request
    bypass_cache = request.args.get('bypass_cache', '').lower() == 'true'
    now = time.time()
    if bypass_cache or _cache["data"] is None or (now - _cache["timestamp"]) > CACHE_DURATION:
        data = parse_release_notes()
        if "error" not in data:
            _cache["data"] = data
            _cache["timestamp"] = now
        else:
            # If fetch fails but we have old cached data, serve that instead of error
            if _cache["data"] is not None:
                return jsonify(_cache["data"])
            return jsonify(data), 500
    return jsonify(_cache["data"])

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
