# chatbot_service.py
from flask import Flask, request, jsonify, render_template
import requests # To make HTTP requests to your Node.js backend
import re # For simple regex-based NLU
from collections import defaultdict # To group meter data for better responses
from flask_cors import CORS # Import CORS for cross-origin requests

app = Flask(__name__)
# Enable CORS for your Flask app. For development, this allows all origins.
# In production, you'd restrict this to your specific React app's domain (e.g., CORS(app, origins="http://localhost:3000"))
CORS(app)

# URL for your existing Node.js backend (app.js)
NODE_BACKEND_URL = "http://localhost:5000"

# --- Simple NLU (Natural Language Understanding) ---
# For a real-world application, consider dedicated NLU libraries/frameworks like Rasa, spaCy, NLTK, or Google Dialogflow.
def understand_user_input(user_message):
    message = user_message.lower()

    if re.search(r'\b(hi|hello|hey)\b', message):
        return {"intent": "greet"}
    if re.search(r'\b(bye|goodbye|see you)\b', message):
        return {"intent": "goodbye"}

    # Intent: Get all meter data
    if re.search(r'\b(all meter data|all machines|whats happening|current readings)\b', message):
        return {"intent": "get_all_meter_data"}

    # Intent: Get specific meter data (e.g., kW for machine X, PF for meter 123)
    if re.search(r'\b(kw|kwh|pf|power consumption|efficiency|meter|machine)\b', message):
        intent = "get_specific_meter_data"
        entity = {}
        
        # Try to extract machine name (simple regex, improve for production)
        # Looks for phrases like "machine X", "unit Y", "line Z"
        machine_match = re.search(r'(?:machine|unit|line|name)\s*([\w\s-]+)', message)
        if machine_match:
            entity['machine_name'] = machine_match.group(1).strip()
            
        # Try to extract meter ID
        # Looks for "meter 123", "id 456" or just "123" if preceded by "meter"
        meter_id_match = re.search(r'(?:meter|id)\s*(\d+)', message)
        if meter_id_match:
            entity['meter_id'] = meter_id_match.group(1).strip()

        # Try to extract data point (kW, kWh, PF)
        if re.search(r'\bkw\b', message):
            entity['data_point'] = 'Kw'
        elif re.search(r'\bkwh\b', message):
            entity['data_point'] = 'Kwh'
        elif re.search(r'\bpf\b', message):
            entity['data_point'] = 'Pf'
        elif re.search(r'\bpower consumption\b', message):
            entity['data_point'] = 'Kw' # Map power consumption to Kw for simplicity

        return {"intent": intent, "entity": entity}

    # Intent: Get alerts
    if re.search(r'\b(critical alerts|urgent alerts|urgent issues)\b', message):
        return {"intent": "get_alerts", "entity": {"alert_type": "critical"}}
    if re.search(r'\b(all alerts|recent alerts|show alerts)\b', message) and not re.search(r'\bcritical\b', message):
        return {"intent": "get_alerts", "entity": {"alert_type": "all"}}
    
    # Intent: Get general dashboard status (add if your Node.js backend has a /api/status or similar)
    if re.search(r'\b(dashboard status|system status|is everything up)\b', message):
        return {"intent": "get_dashboard_status"}

    return {"intent": "unknown"}

# --- Chatbot Core Logic ---
@app.route('/')
def index():
    # This serves the HTML file for the chatbot UI directly from Flask
    return render_template('chatbot_ui.html')

@app.route('/chat', methods=['POST'])
def chat():
    user_message = request.json.get('message')
    if not user_message:
        return jsonify({"response": "Please type a message."})

    nlu_result = understand_user_input(user_message)
    intent = nlu_result["intent"]
    entity = nlu_result.get("entity", {})

    response_message = "I'm not sure how to respond to that. Can you please rephrase? You can ask me about 'all meter data', 'kW for machine X', 'critical alerts', or 'all alerts'."

    try:
        if intent == "greet":
            response_message = "Hello! I'm your Dashboard Assistant. How can I help you with your energy dashboard data today?"
        elif intent == "goodbye":
            response_message = "Goodbye! Have a productive day."
        
        elif intent == "get_all_meter_data":
            # Call your Node.js backend for segregated data
            response = requests.get(f"{NODE_BACKEND_URL}/api/segregated")
            response.raise_for_status() # Raise an exception for HTTP errors (4xx or 5xx)
            segregated_data = response.json()

            if segregated_data:
                # Group data by machine/meter for better display
                meter_overview = defaultdict(dict)
                for entry in segregated_data:
                    meter_overview[entry['met_id']]['machine_name'] = entry['machine_name']
                    meter_overview[entry['met_id']][entry['tagname']] = entry['value']
                
                response_parts = ["Here's an overview of your active meters:"]
                for met_id, data in meter_overview.items():
                    response_parts.append(
                        f"- **{data.get('machine_name', f'Meter {met_id}')}**: "
                        f"kW={data.get('Kw', 'N/A')} kW, "
                        f"kWh={data.get('Kwh', 'N/A')} kWh, "
                        f"PF={data.get('Pf', 'N/A')}"
                    )
                response_message = "\n".join(response_parts)
            else:
                response_message = "No meter data currently available from your dashboard."

        elif intent == "get_specific_meter_data":
            machine_name_query = entity.get('machine_name')
            meter_id_query = entity.get('meter_id')
            data_point_query = entity.get('data_point')

            if not (machine_name_query or meter_id_query):
                response_message = "Please specify a machine name or meter ID to get specific data. For example: 'What's the kW for machine A?' or 'Show me PF for meter 123'."
            else:
                response = requests.get(f"{NODE_BACKEND_URL}/api/segregated")
                response.raise_for_status()
                segregated_data = response.json()

                found_meter_entries = []
                if meter_id_query:
                    found_meter_entries = [e for e in segregated_data if str(e['met_id']) == meter_id_query]
                elif machine_name_query:
                    # Case-insensitive partial match for machine name
                    found_meter_entries = [e for e in segregated_data if machine_name_query.lower() in e['machine_name'].lower()]
                
                if found_meter_entries:
                    # Group the found entries by meter ID
                    grouped_data = defaultdict(dict)
                    for entry in found_meter_entries:
                        grouped_data[entry['met_id']]['machine_name'] = entry['machine_name']
                        grouped_data[entry['met_id']][entry['tagname']] = entry['value']
                    
                    if len(grouped_data) > 1 and not (meter_id_query):
                        # If multiple machines match a general name, ask for clarification
                        matched_names = [data['machine_name'] for data in grouped_data.values()]
                        response_message = f"Multiple machines found: {', '.join(matched_names)}. Which one are you interested in?"
                    else:
                        # Take the first (or only) meter found that matches
                        target_meter_id = list(grouped_data.keys())[0]
                        meter_data = grouped_data[target_meter_id]
                        
                        machine_display_name = meter_data.get('machine_name', f'Meter {target_meter_id}')
                        
                        if data_point_query:
                            value = meter_data.get(data_point_query, 'N/A')
                            if value != 'N/A':
                                 unit = ''
                                 if data_point_query == 'Kw': unit = ' kW'
                                 elif data_point_query == 'Kwh': unit = ' kWh'
                                 elif data_point_query == 'Pf': unit = '' # PF is a ratio
                                 response_message = f"The current {data_point_query} for {machine_display_name} (Meter {target_meter_id}) is {value}{unit}."
                            else:
                                 response_message = f"Could not find {data_point_query} data for {machine_display_name}. Available: Kw, Kwh, Pf."
                        else:
                            response_message = (
                                f"Here are the current readings for {machine_display_name} (Meter {target_meter_id}):\n"
                                f"- kW: {meter_data.get('Kw', 'N/A')} kW\n"
                                f"- kWh: {meter_data.get('Kwh', 'N/A')} kWh\n"
                                f"- Power Factor (PF): {meter_data.get('Pf', 'N/A')}"
                            )
                else:
                    response_message = f"Could not find data for machine/meter '{machine_name_query or meter_id_query}'. Please check the name or ID."

        elif intent == "get_alerts":
            alert_type_filter = entity.get("alert_type")
            response = requests.get(f"{NODE_BACKEND_URL}/api/alerts")
            response.raise_for_status()
            alerts_data = response.json()

            filtered_alerts = []
            if alerts_data:
                if alert_type_filter == "critical":
                    filtered_alerts = [a for a in alerts_data if a.get('type', '').lower() == 'critical']
                elif alert_type_filter == "all":
                    filtered_alerts = alerts_data
            
            if filtered_alerts:
                header = f"Here are the {'critical' if alert_type_filter == 'critical' else 'recent'} alerts:"
                alert_list = []
                for alert in filtered_alerts[:5]: # Limit to 5 alerts for brevity in chat
                    # Assuming alert structure based on common Node.js backend response for alerts
                    # Adapt these keys (e.g., 'message', 'timestamp', 'machine_name') to your actual alert object structure from Node.js
                    message = alert.get('message', 'No message').replace('\n', ' ')
                    timestamp = alert.get('timestamp', 'N/A')
                    source = alert.get('machine_name', alert.get('met_id', 'Unknown')) # Try to get machine name or meter ID
                    type_str = alert.get('type', 'Alert').upper()
                    alert_list.append(f"- [{type_str}] {message} (Source: {source}) at {timestamp}")
                response_message = header + "\n" + "\n".join(alert_list)
                if len(filtered_alerts) > 5:
                    response_message += "\n...and more. You can check the Alerts tab on your dashboard for a full list."
            else:
                response_message = f"No {'critical' if alert_type_filter == 'critical' else ''} alerts found at the moment."
        
        elif intent == "get_dashboard_status":
            # Your current app.js doesn't have a direct /api/dashboard/status
            # You would need to add this endpoint to your Node.js backend if you want a detailed status
            response_message = (
                "I can tell you your backend server is running if I'm able to get data. "
                "For a detailed dashboard status, an API endpoint needs to be implemented on your Node.js backend. "
                "However, if you're getting meter data and alerts, the core systems are likely operational!"
            )


    except requests.exceptions.ConnectionError:
        response_message = "I'm sorry, I can't connect to your dashboard backend. Please ensure your Node.js server is running on http://localhost:5000."
    except requests.exceptions.HTTPError as e:
        status_code = e.response.status_code
        if status_code == 404:
            response_message = "I'm sorry, the data requested was not found on your dashboard backend."
        elif status_code == 500:
            response_message = "There's an internal server error on your dashboard backend. Please check its logs."
        else:
            response_message = f"An HTTP error occurred ({status_code}) while fetching data from your dashboard. Error: {e}"
    except Exception as e:
        print(f"An unexpected error occurred in chatbot_service: {e}")
        response_message = "An unexpected error occurred in the chatbot service. Please try again or contact support."

    return jsonify({"response": response_message})

if __name__ == '__main__':
    # Run this Flask app for your chatbot
    # It will run on port 5001 to not conflict with your Node.js backend (5000)
    app.run(port=5001, debug=True)
    print("Chatbot Service running on http://127.0.0.1:5001")