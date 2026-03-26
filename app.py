from flask import Flask, request, jsonify, send_from_directory
from pathlib import Path

app = Flask(__name__, static_folder='.', static_url_path='')

DATA = {
    'users': [],
    'records': []
}

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    email = data.get('email')
    if not email:
        return jsonify({'error': 'missing email'}), 400
    for u in DATA['users']:
        if u['email'] == email:
            return jsonify({'error': 'user exists'}), 400
    DATA['users'].append({
        'name': data.get('name'),
        'email': email,
        'password': data.get('password')
    })
    return jsonify({'message': 'registered'}), 200

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email')
    password = data.get('password')
    for u in DATA['users']:
        if u.get('email') == email and u.get('password') == password:
            return jsonify({'token': 'dummy-token'})
    return jsonify({'error': 'invalid credentials'}), 401

@app.route('/api/add', methods=['POST'])
def add_record():
    data = request.get_json() or {}
    try:
        rec = {
            'steps': int(data.get('steps') or 0),
            'heart_rate': int(data.get('heart_rate') or 0),
            'sleep': float(data.get('sleep') or 0),
            'calories': int(data.get('calories') or 0),
            'weight': float(data.get('weight')) if data.get('weight') not in (None, '') else None,
            'height': float(data.get('height')) if data.get('height') not in (None, '') else None,
            'bmi': float(data.get('bmi')) if data.get('bmi') not in (None, '') else None
        }
    except Exception:
        return jsonify({'error': 'invalid data'}), 400
    DATA['records'].append(rec)
    return jsonify({'message': 'added'}), 200

@app.route('/api/summary', methods=['GET'])
def summary():
    total = len(DATA['records'])
    avg_steps = sum(r.get('steps', 0) for r in DATA['records']) / total if total else 0
    # compute average BMI if available
    bmis = [r.get('bmi') for r in DATA['records'] if r.get('bmi') is not None]
    avg_bmi = (sum(bmis) / len(bmis)) if bmis else None
    return jsonify({'total_records': total, 'avg_steps': avg_steps, 'avg_bmi': avg_bmi}), 200


@app.route('/api/records', methods=['GET'])
def records():
    # return all stored records (development only)
    return jsonify(DATA['records']), 200

# Serve static files (index.html, css/, js/, pages/)
@app.route('/', defaults={'path': 'index.html'})
@app.route('/<path:path>')
def serve(path):
    p = Path(path)
    if p.is_file():
        return send_from_directory('.', path)
    return send_from_directory('.', 'index.html')

if __name__ == '__main__':
    # Runs on port 5000 by default
    app.run(host='0.0.0.0', port=5000, debug=True)
